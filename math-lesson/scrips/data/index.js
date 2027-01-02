// Persistence layer for lesson attempts and speed-quiz results.
//
// Every write is fire-and-forget: an answer must never wait on the network.
// Writes that fail (offline, CDN hiccup) are parked in a localStorage outbox
// and retried on the next successful write or sign-in, so a flaky connection
// costs nothing. While signed out (guest), every call is a no-op.

const DATA_OUTBOX_KEY = 'mathLessonOutbox';

var currentUserId = null;

function readOutbox() {
    try {
        let raw = localStorage.getItem(DATA_OUTBOX_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch (e) {
        return [];
    }
}

function writeOutbox(entries) {
    try {
        localStorage.setItem(DATA_OUTBOX_KEY, JSON.stringify(entries));
    } catch (e) {
        // storage full or unavailable — dropping queued rows is preferable to
        // breaking the lesson the child is in the middle of
    }
}

function queueForRetry(table, row) {
    let entries = readOutbox();
    entries.push({ table: table, row: row });
    writeOutbox(entries);
}

function flushOutbox() {
    if (!currentUserId) {
        return;
    }

    let entries = readOutbox();
    if (!entries.length) {
        return;
    }

    // Rows belonging to a different account stay queued rather than being sent
    // (RLS would reject them) or dropped (that would lose the other kid's work).
    let mine = entries.filter(function (e) { return e.row.user_id === currentUserId; });
    let others = entries.filter(function (e) { return e.row.user_id !== currentUserId; });
    if (!mine.length) {
        return;
    }

    writeOutbox(others);

    mine.forEach(function (entry) {
        supabaseClient.from(entry.table).insert(entry.row).then(function (result) {
            if (result.error) {
                queueForRetry(entry.table, entry.row);
            }
        });
    });
}

// Clearing the oldest outstanding mistake in the lesson just practised, so the
// dashboard shrinks as a child works rather than only ever growing.
//
// It clears a mistake from that topic, not the exact question that was missed:
// the correct answer is never stored, so an exact re-ask is not possible after
// the fact. Nothing claims otherwise in the wording.
function clearOldestMistake(lessonId) {
    if (!currentUserId || !lessonId) {
        return;
    }

    supabaseClient
        .from('attempts')
        .select('id')
        .eq('lesson_id', lessonId)
        .eq('is_correct', false)
        .is('fixed_at', null)
        .order('created_at', { ascending: true })
        .limit(1)
        .then(function (result) {
            if (result.error || !result.data.length) {
                return;
            }
            return supabaseClient
                .from('attempts')
                .update({ fixed_at: new Date().toISOString() })
                .eq('id', result.data[0].id);
        });
}

function fetchFixedMistakeCount(range) {
    if (!currentUserId) {
        return Promise.resolve(0);
    }

    let since = rangeStartISO(range);
    let query = supabaseClient
        .from('attempts')
        .select('id', { count: 'exact', head: true })
        .eq('is_correct', false)
        .not('fixed_at', 'is', null);

    if (since) {
        query = query.gte('created_at', since);
    }

    return query.then(function (result) {
        return result.error ? 0 : result.count;
    });
}

function recordAttempt(lessonId, isCorrect, expression, responseMs) {
    if (!currentUserId || !lessonId) {
        return;
    }

    let row = {
        user_id: currentUserId,
        lesson_id: lessonId,
        is_correct: !!isCorrect,
        expression: expression || null,
        response_ms: typeof responseMs === 'number' ? responseMs : null
    };

    supabaseClient.from('attempts').insert(row).then(function (result) {
        if (result.error) {
            queueForRetry('attempts', row);
            return;
        }
        flushOutbox();
    });

    if (isCorrect) {
        clearOldestMistake(lessonId);
    }
}

// Resolves once the round is saved, or queued to try again.
function recordQuizResult(mode, size, correctCount, durationMs, kind, answerBy) {
    if (!currentUserId) {
        return Promise.resolve();
    }

    let row = {
        user_id: currentUserId,
        mode: mode,
        size: size,
        correct_count: correctCount,
        duration_ms: durationMs,
        kind: kind || 'count',
        answer_by: answerBy || 'typed'
    };

    return supabaseClient.from('quiz_results').insert(row).then(function (result) {
        if (result.error) {
            queueForRetry('quiz_results', row);
            return;
        }
        flushOutbox();
    });
}

function recordFinalQuizResult(grade, correctCount, total) {
    if (!currentUserId) {
        return;
    }

    let row = {
        user_id: currentUserId,
        grade: grade,
        correct_count: correctCount,
        total: total
    };

    supabaseClient.from('final_quiz_results').insert(row).then(function (result) {
        if (result.error) {
            queueForRetry('final_quiz_results', row);
            return;
        }
        flushOutbox();
    });
}

// Newest first, so the first row seen for a grade is its latest score. Null means
// the request failed, which must not read as a child with no trophies.
function fetchFinalQuizResults() {
    if (!currentUserId) {
        return Promise.resolve({});
    }

    return supabaseClient
        .from('final_quiz_results')
        .select('grade, correct_count, total, created_at')
        .order('created_at', { ascending: false })
        .limit(1000)
        .then(function (result) {
            if (result.error) {
                return null;
            }

            let latest = {};
            result.data.forEach(function (row) {
                let score = { correct: row.correct_count, total: row.total, at: row.created_at };
                latest[row.grade] = latest[row.grade] || Object.assign({ best: null }, score);
                latest[row.grade].best = betterFinalQuizScore(latest[row.grade].best, score);
            });
            return latest;
        });
}

function recordMockExamResult(exam, score) {
    if (!currentUserId) {
        return;
    }

    let row = { user_id: currentUserId, exam: exam, score: score };

    supabaseClient.from('mock_exam_results').insert(row).then(function (result) {
        if (result.error) {
            queueForRetry('mock_exam_results', row);
            return;
        }
        flushOutbox();
    });
}

// The same shape as a guest's results on the device: the latest score per paper,
// and the best. Null means the request failed, not that nothing was sat.
function fetchMockExamResults() {
    if (!currentUserId) {
        return Promise.resolve({});
    }

    return supabaseClient
        .from('mock_exam_results')
        .select('exam, score, created_at')
        .order('created_at', { ascending: false })
        .limit(1000)
        .then(function (result) {
            if (result.error) {
                return null;
            }

            let latest = {};
            result.data.forEach(function (row) {
                let score = { score: +row.score, at: row.created_at };
                latest[row.exam] = latest[row.exam] || Object.assign({ best: score }, score);
                if (score.score > latest[row.exam].best.score) {
                    latest[row.exam].best = score;
                }
            });
            return latest;
        });
}

// Answers per day in the child's own time zone. Null means the request failed,
// which is different from a new account with no days yet.
function fetchDailyActivity() {
    if (!currentUserId) {
        return Promise.resolve(null);
    }

    return supabaseClient
        .rpc('daily_activity', { tz: Intl.DateTimeFormat().resolvedOptions().timeZone })
        .then(function (result) {
            return result.error ? null : result.data;
        });
}

// Two different notions of "best": a fixed-count round is the fastest perfect
// run, a timed one is the highest score. Returns whichever this kind means.
function fetchBestQuizResult(mode, size, kind, answerBy) {
    if (!currentUserId) {
        return Promise.resolve(null);
    }

    let timed = kind === 'timed';
    let query = supabaseClient
        .from('quiz_results')
        .select(timed ? 'correct_count' : 'duration_ms')
        .eq('mode', mode)
        .eq('size', size)
        .eq('kind', kind || 'count')
        .eq('answer_by', answerBy || 'typed');

    if (!timed) {
        query = query.eq('correct_count', size);   // only perfect runs count
    }

    return query
        .order(timed ? 'correct_count' : 'duration_ms', { ascending: !timed })
        .limit(1)
        .then(function (result) {
            if (result.error || !result.data.length) {
                return null;
            }
            return timed ? result.data[0].correct_count : result.data[0].duration_ms;
        });
}

// This week's best round of everyone who has done this drill: the first five, plus
// the child and whoever is just ahead. Null is a failed request.
function fetchSpeedQuizRanking(mode, size, kind, answerBy) {
    return callSpeedQuizRanking('speed_quiz_week_ranking', mode, size, kind, answerBy);
}

// Who won each week before this one, newest first. Null is a failed request.
function fetchSpeedQuizWinners(mode, size, kind, answerBy) {
    return callSpeedQuizRanking('speed_quiz_week_winners', mode, size, kind, answerBy);
}

function callSpeedQuizRanking(name, mode, size, kind, answerBy) {
    return supabaseClient
        .rpc(name, { p_mode: mode, p_kind: kind, p_size: size, p_answer_by: answerBy })
        .then(function (result) {
            return result.error ? null : result.data;
        });
}

// Start of the calendar period, in the child's own timezone, or null for "all".
function rangeStartISO(range) {
    if (!range || range === 'all') {
        return null;
    }

    let now = new Date();
    let start = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (range === 'week') {
        // week starts Monday; getDay() is 0 for Sunday
        let weekday = (start.getDay() + 6) % 7;
        start.setDate(start.getDate() - weekday);
    } else if (range === 'month') {
        start.setDate(1);
    } else if (range === 'year') {
        start.setMonth(0, 1);
    }

    return start.toISOString();
}

// Aggregated in Postgres rather than client-side: PostgREST caps rows at 1000
// by default, so summing attempts in the browser would quietly under-report
// once a child passes that many.
function fetchLessonStats(range) {
    if (!currentUserId) {
        return Promise.resolve([]);
    }

    return supabaseClient
        .rpc('lesson_stats_since', { since: rangeStartISO(range) })
        .then(function (result) {
            return result.error ? [] : result.data;
        });
}

function fetchRecentMistakes(limit, range) {
    if (!currentUserId) {
        return Promise.resolve([]);
    }

    let since = rangeStartISO(range);
    let query = supabaseClient
        .from('attempts')
        .select('lesson_id, expression, created_at')
        .eq('is_correct', false)
        .is('fixed_at', null)
        .not('expression', 'is', null);

    if (since) {
        query = query.gte('created_at', since);
    }

    return query
        .order('created_at', { ascending: false })
        .limit(limit || 10)
        .then(function (result) {
            return result.error ? [] : result.data;
        });
}

function fetchLessonAttempts(lessonId, limit) {
    if (!currentUserId) {
        return Promise.resolve([]);
    }

    return supabaseClient
        .from('attempts')
        .select('is_correct, expression, created_at, response_ms')
        .eq('lesson_id', lessonId)
        .order('created_at', { ascending: false })
        .limit(limit || 50)
        .then(function (result) {
            return result.error ? [] : result.data;
        });
}

function fetchQuizBests(range) {
    if (!currentUserId) {
        return Promise.resolve([]);
    }

    let since = rangeStartISO(range);
    let query = supabaseClient
        .from('quiz_results')
        .select('kind, answer_by, mode, size, duration_ms, correct_count');

    if (since) {
        query = query.gte('created_at', since);
    }

    return query
        .order('duration_ms', { ascending: true })
        .then(function (result) {
            return result.error ? [] : result.data;
        });
}

supabaseClient.auth.onAuthStateChange(function (event, session) {
    currentUserId = session ? session.user.id : null;
    flushOutbox();
});

supabaseClient.auth.getSession().then(function (result) {
    currentUserId = result.data.session ? result.data.session.user.id : null;
    flushOutbox();
});
