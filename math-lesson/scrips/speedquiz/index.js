var speedQuizObj = {
    mode: "+",
    size: 100,
    kind: "count",     // "count" = finish a fixed set, "timed" = as many as possible
    layout: "sheet",   // "sheet" = one question per card, "grid" = shared headers
    answer: "typed",   // "typed" = fill in the boxes, "choice" = tap one of three
    questions: [],
    current: 0,        // the question on screen, for "choice"
    shownAt: 0,
    rowHeaders: [],
    colHeaders: [],
    running: false,
    startTime: 0,
    timerInterval: null,
}

// The page is one of three things at a time: "setup" to choose the drill,
// "running" with only the questions under a thin bar, and "result".
function showSpeedQuizStage(stage) {
    let panel = $('#speedQuizPanel');
    let isNew = panel.attr('data-stage') !== stage;

    panel.attr('data-stage', stage);
    $('body').toggleClass('sq-running', stage === 'running');
    // picking an option stays on the same stage, and must not move the page
    if (isNew && $('#content_speedquiz').hasClass('active')) {
        appMain.scrollTop = 0;
        updateNavbar();
    }
}

const SPEED_QUIZ_TIMED_SECONDS = 60;
// Deliberately more than anyone can finish in the time, so the clock is always
// what stops the round rather than running out of questions.
const SPEED_QUIZ_TIMED_QUESTIONS = 200;

function speedQuizQuestionCount() {
    return speedQuizObj.kind === 'timed' ? SPEED_QUIZ_TIMED_QUESTIONS : speedQuizObj.size;
}

// Shows the "leave running quiz?" modal only if a round is in progress;
// otherwise runs the action immediately. On confirm, hides the modal then
// runs the action.
function confirmSpeedQuizLeave(onConfirm, message, confirmLabel) {
    if (!speedQuizObj.running) {
        onConfirm();
        return;
    }

    let modal = bootstrap.Modal.getOrCreateInstance(document.getElementById('speedQuizLeaveModal'));

    $('#speedQuizLeaveMessage').text(message ||
        'กำลังทำแบบฝึกคำนวณเร็วอยู่ ถ้าออกตอนนี้ความคืบหน้าจะหายไป ต้องการออกจากหน้านี้หรือไม่?');
    $('#speedQuizLeaveConfirmBtn').text(confirmLabel || 'ออกจากหน้านี้');

    $('#speedQuizLeaveConfirmBtn').off('click.speedQuizLeave').on('click.speedQuizLeave', function () {
        modal.hide();
        onConfirm();
    });

    modal.show();
}

function shuffleSpeedQuizArray(arr) {
    let a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
        let j = parseInt(Math.random() * (i + 1));
        let temp = a[i];
        a[i] = a[j];
        a[j] = temp;
    }
    return a;
}

// Every pairing of the two digit sets is built and then shuffled, rather than
// drawing random pairs. That keeps the point of the drill: across a full round
// each combination appears exactly once, so no fact is practised twice while
// another is missed.
function expectedSpeedQuizAnswer(a, b) {
    return speedQuizObj.mode === '+' ? a + b
        : speedQuizObj.mode === '-' ? a - b
        : a * b;
}

function generateSpeedQuizQuestions() {
    let digits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    let firsts = speedQuizObj.mode === '-'
        ? [9, 10, 11, 12, 13, 14, 15, 16, 17, 18]   // keeps every answer >= 0
        : digits;

    // Both layouts end up with the same list of questions, so marking and
    // keyboard navigation stay identical; only the drawing differs.
    let wanted = speedQuizQuestionCount();

    if (speedQuizUsesTable()) {
        // rows repeat once the digit set runs out, which timed rounds need
        speedQuizObj.rowHeaders = [];
        while (speedQuizObj.rowHeaders.length < wanted / 10) {
            speedQuizObj.rowHeaders = speedQuizObj.rowHeaders.concat(shuffleSpeedQuizArray(firsts));
        }
        speedQuizObj.rowHeaders = speedQuizObj.rowHeaders.slice(0, wanted / 10);
        speedQuizObj.colHeaders = shuffleSpeedQuizArray(digits);

        speedQuizObj.questions = [];
        speedQuizObj.rowHeaders.forEach(function (a) {
            speedQuizObj.colHeaders.forEach(function (b) {
                speedQuizObj.questions.push({ a: a, b: b, expected: expectedSpeedQuizAnswer(a, b) });
            });
        });
        return;
    }

    let pairs = [];
    firsts.forEach(function (a) {
        digits.forEach(function (b) {
            pairs.push({ a: a, b: b });
        });
    });

    // Each pass is a fresh shuffle of every combination, so a timed round only
    // starts repeating facts once it has been through them all.
    let picked = [];
    while (picked.length < wanted) {
        picked = picked.concat(shuffleSpeedQuizArray(pairs));
    }

    speedQuizObj.questions = picked
        .slice(0, wanted)
        .map(function (p) {
            return { a: p.a, b: p.b, expected: expectedSpeedQuizAnswer(p.a, p.b) };
        });
}

// three choices show one question at a time, so there is no layout to pick
function speedQuizUsesTable() {
    return speedQuizObj.layout === 'grid' && speedQuizObj.answer === 'typed';
}

function speedQuizSymbol() {
    return speedQuizObj.mode === '*' ? '×' : speedQuizObj.mode;
}

function speedQuizInputHtml(index) {
    return '<input type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" ' +
        'autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" ' +
        'class="speed-quiz-input" data-index="' + index + '">';
}

const SPEED_QUIZ_MODE_NAMES = { '+': 'บวก', '-': 'ลบ', '*': 'คูณ' };

function renderSpeedQuizSheet() {
    // The sign is not on the cards: the whole round uses one operation, and the
    // bar above keeps it in view.
    let cards = speedQuizObj.questions.map(function (q, i) {
        return '<div class="speed-quiz-item">' +
            '<span class="sq-first">' + q.a + '</span>' +
            '<span class="sq-second">' + q.b + '</span>' +
            speedQuizInputHtml(i) +
        '</div>';
    }).join('');

    $('#speedQuizGrid')
        .removeClass('speed-quiz-sheet')
        .html('<div class="speed-quiz-sheet">' + cards + '</div>');
}

function renderSpeedQuizTable() {
    let html = '<table class="speed-quiz-table"><thead><tr><th class="corner-cell">' +
        speedQuizSymbol() + '</th>';

    speedQuizObj.colHeaders.forEach(function (b) {
        html += '<th>' + b + '</th>';
    });
    html += '</tr></thead><tbody>';

    speedQuizObj.rowHeaders.forEach(function (a, r) {
        html += '<tr><th>' + a + '</th>';
        for (let c = 0; c < speedQuizObj.colHeaders.length; c++) {
            html += '<td>' + speedQuizInputHtml(r * 10 + c) + '</td>';
        }
        html += '</tr>';
    });
    html += '</tbody></table>';

    $('#speedQuizGrid').removeClass('speed-quiz-sheet').html(html);
}

function renderSpeedQuizGrid() {
    if (speedQuizUsesTable()) {
        renderSpeedQuizTable();
        return;
    }
    renderSpeedQuizSheet();
}

function formatSpeedQuizTime(ms) {
    let totalSeconds = Math.floor(ms / 1000);
    let minutes = Math.floor(totalSeconds / 60);
    let seconds = totalSeconds % 60;
    let pad = function (n) { return n < 10 ? '0' + n : '' + n; };
    return pad(minutes) + ':' + pad(seconds);
}

function updateSpeedQuizTimerDisplay() {
    let elapsed = Date.now() - speedQuizObj.startTime;

    if (speedQuizObj.kind !== 'timed') {
        $('#speedQuizTimer').text(formatSpeedQuizTime(elapsed));
        return;
    }

    let remaining = Math.max(0, SPEED_QUIZ_TIMED_SECONDS * 1000 - elapsed);
    $('#speedQuizTimer')
        .text(formatSpeedQuizTime(remaining))
        .toggleClass('is-running-out', remaining <= 10000 && remaining > 0);

    if (remaining === 0 && speedQuizObj.running) {
        finishSpeedQuiz(true);
    }
}

function getSpeedQuizStorageKey() {
    let key = speedQuizObj.kind === 'timed'
        ? 'speedQuizBestScore_' + speedQuizObj.mode
        : 'speedQuizBestTime_' + speedQuizObj.mode + '_' + speedQuizObj.size;
    return speedQuizObj.answer === 'choice' ? key + '_choice' : key;
}

function getLocalSpeedQuizBestTime() {
    let stored = localStorage.getItem(getSpeedQuizStorageKey());
    return stored ? +stored : null;
}

// A fixed-count round is better when it is faster; a timed one when more
// questions were answered correctly. Same slot on screen, opposite comparison.
function isBetterSpeedQuizResult(candidate, current) {
    if (current === null) {
        return true;
    }
    return speedQuizObj.kind === 'timed' ? candidate > current : candidate < current;
}

function formatSpeedQuizBest(value) {
    if (value === null) {
        return speedQuizObj.kind === 'timed' ? '- ข้อ' : '--:--';
    }
    return speedQuizObj.kind === 'timed' ? value + ' ข้อ' : formatSpeedQuizTime(value);
}

// Signed in: the account's best time follows the child across devices.
// Guest: the local best time still works exactly as before.
function loadSpeedQuizBestTime() {
    let mode = speedQuizObj.mode;
    let size = speedQuizObj.size;
    let localBest = getLocalSpeedQuizBestTime();

    let kind = speedQuizObj.kind;
    let answer = speedQuizObj.answer;
    $('.sq-best').text(formatSpeedQuizBest(localBest));

    if (typeof fetchBestQuizResult !== 'function') {
        return;
    }

    fetchBestQuizResult(mode, kind === 'timed' ? SPEED_QUIZ_TIMED_SECONDS : size, kind, answer)
        .then(function (remoteBest) {
            // the selection may have changed while the request was in flight
            if (speedQuizObj.mode !== mode || speedQuizObj.size !== size || speedQuizObj.kind !== kind ||
                speedQuizObj.answer !== answer) {
                return;
            }
            let best = localBest;
            if (remoteBest !== null && isBetterSpeedQuizResult(remoteBest, best)) {
                best = remoteBest;
            }
            $('.sq-best').text(formatSpeedQuizBest(best));
        });
}

function saveSpeedQuizBestTime(value) {
    let key = getSpeedQuizStorageKey();
    let stored = localStorage.getItem(key);
    let isNewRecord = isBetterSpeedQuizResult(value, stored === null ? null : +stored);
    speedQuizObj.previousBest = stored === null ? null : +stored;
    if (isNewRecord) {
        localStorage.setItem(key, String(value));
        loadSpeedQuizBestTime();
    }
    return isNewRecord;
}

// how much better than the child's own last best
function speedQuizGainText(value) {
    let before = speedQuizObj.previousBest;
    if (before === null) {
        return '';
    }
    if (speedQuizObj.kind === 'timed') {
        return ' มากขึ้น ' + (value - before) + ' ข้อ';
    }
    let seconds = Math.floor(before / 1000) - Math.floor(value / 1000);
    return seconds > 0 ? ' เร็วขึ้น ' + seconds + ' วินาที' : '';
}

function showSpeedQuizResult(correctCount, elapsedMs, isNewRecord, answeredCount, endedByTimeout) {
    let isTimed = speedQuizObj.kind === 'timed';
    let isPerfect = !isTimed && correctCount === speedQuizObj.size;
    let title = isTimed
        ? (endedByTimeout ? 'หมดเวลา! ทำถูก' : 'จบรอบ! ทำถูก')
        : (isPerfect ? 'เก่งมาก ถูกทั้งหมด' : 'ทำถูก');

    $('#speedQuizResultTitle').text(title);
    $('#speedQuizResultScore').text(isTimed ? correctCount + ' ข้อ' : correctCount + ' / ' + speedQuizObj.size);
    $('#speedQuizRecord').toggle(isNewRecord);
    $('#speedQuizRecordText').text('สถิติใหม่!' + (isNewRecord ? speedQuizGainText(isTimed ? correctCount : elapsedMs) : ''));
    $('#speedQuizResultLabel').text(isTimed ? 'ตอบไป' : 'เวลา');
    $('#speedQuizResultValue').text(isTimed ? answeredCount + ' ข้อ' : formatSpeedQuizTime(elapsedMs));
    $('#speedQuizReviewNote')
        .text(correctCount < answeredCount ? 'ช่องสีแดงคือข้อที่ยังไม่ถูก' : '')
        .toggle(correctCount < answeredCount);
    // an open keyboard would cover the result
    if (document.activeElement) {
        document.activeElement.blur();
    }
    showSpeedQuizStage('result');
}

function finishSpeedQuiz(endedByTimeout) {
    speedQuizObj.running = false;
    clearInterval(speedQuizObj.timerInterval);
    updateSpeedQuizTimerDisplay();

    let elapsed = Date.now() - speedQuizObj.startTime;
    let correctCount = 0;

    if (speedQuizObj.answer === 'choice') {
        // the review is the same sheet, filled in with what was tapped
        renderSpeedQuizSheet();
        $('.speed-quiz-input').each(function (i) {
            let picked = speedQuizObj.questions[i].picked;
            $(this).val(picked === undefined ? '' : picked);
        });
    }

    let answeredCount = 0;
    let typedCount = 0;

    $('.speed-quiz-input').each(function () {
        let question = speedQuizObj.questions[+$(this).data('index')];
        let raw = $(this).val().trim();
        // the answer sits in a card in sheet layout and a cell in grid layout
        let $item = $(this).closest('.speed-quiz-item, td');

        // A timed round always ends with far more questions untouched than
        // attempted; marking those red would bury the ones actually answered.
        if (raw === '' && speedQuizObj.kind === 'timed') {
            $item.removeClass('correct incorrect').addClass('is-untouched');
            return;
        }

        answeredCount++;
        typedCount += raw === '' ? 0 : 1;

        // blank counts as wrong, but must not be read as 0
        if (raw !== '' && +raw === question.expected) {
            $item.removeClass('incorrect').addClass('correct');
            correctCount++;
        } else {
            $item.removeClass('correct').addClass('incorrect');
        }
    });

    let isTimed = speedQuizObj.kind === 'timed';

    // a round with nothing typed says nothing about the child, so it stays out
    // of their record
    let saved = Promise.resolve();
    if (typedCount > 0 && typeof recordQuizResult === 'function') {
        saved = recordQuizResult(
            speedQuizObj.mode,
            isTimed ? SPEED_QUIZ_TIMED_SECONDS : speedQuizObj.size,
            correctCount,
            isTimed ? SPEED_QUIZ_TIMED_SECONDS * 1000 : elapsed,
            speedQuizObj.kind,
            speedQuizObj.answer
        );
    }

    // Lock the grid once it is marked: editing a graded cell would change the
    // number while its correct/incorrect colour stayed from grading, so a cell
    // could show the right answer while still marked wrong. readonly (not
    // disabled) keeps the answers readable and selectable for reviewing.
    $('.speed-quiz-input').prop('readonly', true);

    // A timed round always records a score; a fixed-count one only counts as a
    // time worth keeping when every question was right.
    let isNewRecord = isTimed
        ? (correctCount > 0 && saveSpeedQuizBestTime(correctCount))
        : (correctCount === speedQuizObj.size && saveSpeedQuizBestTime(elapsed));

    showSpeedQuizResult(correctCount, elapsed, isNewRecord, answeredCount, !!endedByTimeout);

    // the round has to be in before the ranking can count it
    $('#speedQuizRanking').hide();
    saved.then(loadSpeedQuizRanking);
}

/* ---------- three choices ---------- */

// A second tap this soon was aimed at the question before.
const SPEED_QUIZ_DOUBLE_TAP_MS = 250;

// The right answer and two near misses, in order of size. How many of the two
// are smaller is drawn first: always one either side would make the middle
// button the answer.
function speedQuizChoicesFor(question) {
    let answer = question.expected;
    let near = [answer - 2, answer - 1, answer + 1, answer + 2];
    if (speedQuizObj.mode === '*') {
        // the neighbours in the times table, which is where the slips land
        near.push(answer - question.a, answer + question.a, answer - question.b, answer + question.b);
    } else {
        near.push(answer + 10);
        // 0 for 9 + 1 would be too easy to rule out
        if (answer > 10) {
            near.push(answer - 10);
        }
    }

    let wrong = shuffleSpeedQuizArray(Array.from(new Set(near)).filter(function (n) {
        return n >= 0 && n !== answer;
    }));
    let smaller = wrong.filter(function (n) { return n < answer; });
    let larger = wrong.filter(function (n) { return n > answer; });
    let below = Math.min(Math.floor(Math.random() * 3), smaller.length);

    return smaller.slice(0, below)
        .concat(answer, larger.slice(0, 2 - below))
        .sort(function (x, y) { return x - y; });
}

function showSpeedQuizChoice() {
    let question = speedQuizObj.questions[speedQuizObj.current];
    let choices = speedQuizChoicesFor(question);

    $('#speedQuizChoiceCount').text('ข้อ ' + (speedQuizObj.current + 1) +
        (speedQuizObj.kind === 'timed' ? '' : ' / ' + speedQuizObj.size));
    $('#speedQuizChoiceQuestion').text(question.a + ' ' + (speedQuizObj.mode === '-' ? '−' : speedQuizSymbol()) + ' ' + question.b);
    $('#speedQuizChoices .sq-choice-btn').each(function (i) {
        $(this).text(choices[i]);
    });
    speedQuizObj.shownAt = Date.now();
}

$('#speedQuizChoices').on('click', '.sq-choice-btn', function () {
    if (!speedQuizObj.running || Date.now() - speedQuizObj.shownAt < SPEED_QUIZ_DOUBLE_TAP_MS) {
        return;
    }
    speedQuizObj.questions[speedQuizObj.current].picked = +$(this).text();
    speedQuizObj.current++;

    if (speedQuizObj.current === speedQuizObj.questions.length) {
        finishSpeedQuiz();
        return;
    }
    showSpeedQuizChoice();
});

function stopSpeedQuizRound() {
    // abandons without marking: stopping is not the same as submitting, and
    // scoring a round the child chose to bin would record a result they never
    // meant to set
    resetSpeedQuizForNewSelection();
}

$('#speedQuizStartBtn, #speedQuizAgainBtn').on('click', beginSpeedQuizRound);
$('#speedQuizChangeBtn').on('click', resetSpeedQuizForNewSelection);

$('#speedQuizStopBtn').on('click', function () {
    confirmSpeedQuizLeave(
        stopSpeedQuizRound,
        'ถ้าหยุดตอนนี้ ข้อที่ทำไว้จะหายไปและจะไม่ถูกตรวจ ต้องการหยุดหรือไม่?',
        'หยุดทำโจทย์'
    );
});

function beginSpeedQuizRound() {
    clearInterval(speedQuizObj.timerInterval);

    generateSpeedQuizQuestions();
    let isChoice = speedQuizObj.answer === 'choice';
    $('#speedQuizPanel').attr('data-answer', speedQuizObj.answer);
    if (isChoice) {
        speedQuizObj.current = 0;
        $('#speedQuizGrid').empty();
        showSpeedQuizChoice();
    } else {
        renderSpeedQuizGrid();
    }
    $('#speedQuizReviewNote').hide();
    $('#speedQuizOperator').html('<span>' + speedQuizSymbol() + '</span> ' + SPEED_QUIZ_MODE_NAMES[speedQuizObj.mode]);
    $('#speedQuizTimer')
        .removeClass('is-running-out')
        .text(speedQuizObj.kind === 'timed' ? formatSpeedQuizTime(SPEED_QUIZ_TIMED_SECONDS * 1000) : '00:00');

    speedQuizObj.running = true;
    speedQuizObj.startTime = Date.now();
    speedQuizObj.timerInterval = setInterval(updateSpeedQuizTimerDisplay, 250);

    // before the focus: a hidden field cannot take it
    showSpeedQuizStage('running');
    $('.speed-quiz-input[data-index="0"]').trigger('focus');
}

function resetSpeedQuizForNewSelection() {
    clearInterval(speedQuizObj.timerInterval);
    speedQuizObj.running = false;
    $('#speedQuizGrid').empty();
    showSpeedQuizStage('setup');
    saveSpeedQuizChoices();
    loadSpeedQuizRanking();
    loadSpeedQuizBestTime();
}

$('#speedQuizModePicker').on('click', '.mode-btn', function () {
    let $btn = $(this);
    confirmSpeedQuizLeave(function () {
        $('#speedQuizModePicker .mode-btn').removeClass('active');
        $btn.addClass('active');
        speedQuizObj.mode = $btn.data('mode');

        resetSpeedQuizForNewSelection();
    });
});

$('#speedQuizSizePicker').on('click', '.mode-btn', function () {
    let $btn = $(this);
    confirmSpeedQuizLeave(function () {
        $('#speedQuizSizePicker .mode-btn').removeClass('active');
        $btn.addClass('active');
        speedQuizObj.size = +$btn.data('size');

        resetSpeedQuizForNewSelection();
    });
});

// A timed round runs until the clock stops it, so the question count is not a
// choice the child makes; hiding it avoids offering a control that does nothing.
function applySpeedQuizKindUI() {
    let timed = speedQuizObj.kind === 'timed';
    // hide the whole row, otherwise its label sits there labelling nothing
    $('#speedQuizSizeOption').toggle(!timed);
    $('#speedQuizLayoutOption').toggle(speedQuizObj.answer === 'typed');
    $('#speedQuizTimerLabel').text(timed ? 'เวลาที่เหลือ' : 'เวลา');
    $('.sq-best-label').text(timed ? 'ทำได้มากที่สุด' : 'สถิติที่ดีที่สุด');
}

$('#speedQuizKindPicker').on('click', '.mode-btn', function () {
    let $btn = $(this);
    confirmSpeedQuizLeave(function () {
        $('#speedQuizKindPicker .mode-btn').removeClass('active');
        $btn.addClass('active');
        speedQuizObj.kind = $btn.data('kind');

        applySpeedQuizKindUI();
        resetSpeedQuizForNewSelection();
    });
});

$('#speedQuizLayoutPicker').on('click', '.mode-btn', function () {
    let $btn = $(this);
    confirmSpeedQuizLeave(function () {
        $('#speedQuizLayoutPicker .mode-btn').removeClass('active');
        $btn.addClass('active');
        speedQuizObj.layout = $btn.data('layout');

        resetSpeedQuizForNewSelection();
    });
});

$('#speedQuizAnswerPicker').on('click', '.mode-btn', function () {
    $('#speedQuizAnswerPicker .mode-btn').removeClass('active');
    $(this).addClass('active');
    speedQuizObj.answer = $(this).data('answer');

    applySpeedQuizKindUI();
    resetSpeedQuizForNewSelection();
});

function advanceSpeedQuizFocus(index) {
    $('.speed-quiz-input[data-index="' + (index + 1) + '"]').trigger('focus');
}

$(document).on('keydown', '.speed-quiz-input', function (e) {
    if (e.key !== 'Enter') {
        return;
    }
    e.preventDefault();
    advanceSpeedQuizFocus(+$(this).data('index'));
});

function countEmptySpeedQuizCells() {
    return $('.speed-quiz-input').filter(function () { return $(this).val().trim() === ''; }).length;
}

// The grid is graded only when the child says they are done, so they get a
// chance to look back over their answers first. Submitting with blanks asks
// first, since those count as wrong and the round cannot be reopened.
$('#speedQuizSubmitBtn').on('click', function () {
    if (!speedQuizObj.running) {
        return;
    }

    // In a timed round nearly every question is expected to be left blank, so
    // warning about them would fire on every single submit.
    let empty = speedQuizObj.kind === 'timed' ? 0 : countEmptySpeedQuizCells();
    if (!empty) {
        finishSpeedQuiz();
        return;
    }

    $('#speedQuizSubmitEmptyCount').text(empty);
    bootstrap.Modal.getOrCreateInstance(document.getElementById('speedQuizSubmitModal')).show();
});

// Grade only once the modal has fully closed. Doing it inline with hide()
// leaves the dialog stuck open: finishSpeedQuiz hides the submit button, which
// is the element Bootstrap returns focus to, and that interrupts its close.
$('#speedQuizSubmitConfirmBtn').on('click', function () {
    let el = document.getElementById('speedQuizSubmitModal');

    $(el).one('hidden.bs.modal', function () {
        if (speedQuizObj.running) {
            finishSpeedQuiz();
        }
    });

    bootstrap.Modal.getInstance(el).hide();
});

$(document).on('focus', '.speed-quiz-input', function () {
    $(this).trigger('select');
});

// switching to another lesson tab while a round is in progress
$(document).on('show.bs.tab', '[data-bs-toggle="list"]', function (e) {
    let leavingSpeedQuiz = e.relatedTarget && e.relatedTarget.id === 'menu_speedquiz';
    if (!leavingSpeedQuiz || !speedQuizObj.running) {
        return;
    }

    e.preventDefault();
    let targetTab = e.target;

    confirmSpeedQuizLeave(function () {
        // the full reset, not just stopping the clock: otherwise coming back
        // finds a dead round still showing its grid and stop/submit buttons
        resetSpeedQuizForNewSelection();
        bootstrap.Tab.getOrCreateInstance(targetTab).show();
    });
});

// a finished round is gone when the child comes back, ready for the next one
$(document).on('hidden.bs.tab', '#menu_speedquiz', function () {
    if (!speedQuizObj.running) {
        resetSpeedQuizForNewSelection();
    }
});

// closing the tab / refreshing / navigating away entirely
window.addEventListener('beforeunload', function (e) {
    if (speedQuizObj.running) {
        e.preventDefault();
        e.returnValue = '';
    }
});

// signing in or out changes whose best time applies
supabaseClient.auth.onAuthStateChange(function () {
    loadSpeedQuizBestTime();
    loadSpeedQuizRanking();
});

/* ---------- ranking ---------- */

let speedQuizRankingRequest = 0;

// Only for the drill that is chosen, and only when signed in: a guest has no
// place in it, and is not asked to sign in for one.
function loadSpeedQuizRanking() {
    let request = ++speedQuizRankingRequest;

    if (!currentUserId) {
        $('#speedQuizRanking').hide();
        return;
    }

    let size = speedQuizObj.kind === 'timed' ? SPEED_QUIZ_TIMED_SECONDS : speedQuizObj.size;
    let drill = [speedQuizObj.mode, size, speedQuizObj.kind, speedQuizObj.answer];

    Promise.all([fetchSpeedQuizRanking.apply(null, drill), fetchSpeedQuizWinners.apply(null, drill)]).then(function (results) {
        // another drill or another child since then
        if (request !== speedQuizRankingRequest) {
            return;
        }
        let rows = results[0];
        // nothing to show is better than an error a child can do nothing about
        $('#speedQuizRanking').toggle(rows !== null);
        if (rows !== null) {
            renderSpeedQuizWinners(results[1] || []);
            renderSpeedQuizRanking(rows);
        }
    });
}

/* ---------- the week, and who won the ones before ---------- */

const THAI_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const HOUR_MS = 60 * 60 * 1000;
const WEEK_HOURS = 7 * 24;

// The week turns over at midnight on Monday in Thailand, wherever the device is.
// The first of January 1970 was a Thursday, four days before a Monday.
function speedQuizWeekLeftText(now) {
    let hoursIn = ((now / HOUR_MS + 7 - 4 * 24) % WEEK_HOURS + WEEK_HOURS) % WEEK_HOURS;
    let left = WEEK_HOURS - hoursIn;

    if (left > 24) {
        return 'เริ่มใหม่ทุกวันจันทร์ เหลืออีก ' + Math.ceil(left / 24) + ' วัน';
    }
    return left > 1 ? 'วันสุดท้ายแล้ว เหลืออีก ' + Math.floor(left) + ' ชั่วโมง' : 'เหลือไม่ถึง 1 ชั่วโมง';
}

function speedQuizWeekText(weekStart) {
    let parts = weekStart.split('-').map(Number);
    let first = new Date(parts[0], parts[1] - 1, parts[2]);
    let last = new Date(parts[0], parts[1] - 1, parts[2] + 6);
    let month = function (date) { return ' ' + THAI_MONTHS[date.getMonth()]; };

    return first.getDate() + (first.getMonth() === last.getMonth() ? '' : month(first)) + ' – ' + last.getDate() + month(last);
}

function speedQuizFace(name) {
    return $('<span class="sq-rank-face" aria-hidden="true">')
        .css('background', speedQuizFaceColour(name))
        .text(Array.from(name)[0].toUpperCase());
}

function speedQuizLastWinner(winners) {
    let mine = winners.find(function (row) { return row.is_me; });
    let shown = mine || winners[0];
    let others = winners.length > 1 ? ' ร่วมกับอีก ' + (winners.length - 1) + ' คน' : '';

    return [
        speedQuizFace(shown.username).append('<i class="bi bi-trophy-fill"></i>'),
        $('<span class="sq-winner-words">').append(
            $('<small>').text('ผู้ชนะสัปดาห์ที่แล้ว' + others),
            $('<b>').text(mine ? shown.username + ' (เธอเอง!)' : shown.username)
        ),
        $('<span class="sq-rank-value">').text(formatSpeedQuizBest(shown.value)),
    ];
}

function renderSpeedQuizWinners(winners) {
    let last = winners.filter(function (row) { return row.weeks_ago === 1; });

    $('#speedQuizRankingLeft').text(speedQuizWeekLeftText(Date.now()));
    $('#speedQuizWinner')
        .toggle(last.length > 0)
        .toggleClass('is-me', last.some(function (row) { return row.is_me; }))
        .empty()
        .append(last.length ? speedQuizLastWinner(last) : []);

    $('#speedQuizWinnersBtn').toggle(winners.length > 0).attr('aria-expanded', false);
    $('#speedQuizWinners').hide().empty().append(winners.map(function (row, i) {
        // level winners share the week they won
        let isSameWeek = i > 0 && winners[i - 1].week_start === row.week_start;
        return $('<li class="sq-winners-row">').toggleClass('is-me', row.is_me).toggleClass('is-same-week', isSameWeek).append(
            $('<span class="sq-winners-week">').text(isSameWeek ? 'ร่วมกับ' : speedQuizWeekText(row.week_start)),
            speedQuizFace(row.username),
            $('<span class="sq-rank-name">').text(row.username),
            $('<span class="sq-rank-value">').text(formatSpeedQuizBest(row.value))
        );
    }));
}

$('#speedQuizWinnersBtn').on('click', function () {
    let isOpen = $(this).attr('aria-expanded') === 'true';
    $(this).attr('aria-expanded', !isOpen);
    $('#speedQuizWinners').toggle(!isOpen);
});

function speedQuizRankingNote(rows) {
    let timed = speedQuizObj.kind === 'timed';
    let at = rows.findIndex(function (row) { return row.is_me; });

    if (at === -1) {
        let how = timed ? 'ลองทำสักรอบ' : 'ทำให้ถูกครบทุกข้อ';
        return rows.length ? how + ' แล้วชื่อของเธอจะขึ้นที่นี่' : 'สัปดาห์นี้ยังไม่มีใครขึ้นอันดับ ' + how + ' มาเป็นคนแรกกัน';
    }

    let me = rows[at];
    if (me.place === 1) {
        return rows.length > 1 && rows[at === 0 ? 1 : 0].place === 1
            ? 'ได้ที่ 1 ร่วมกัน เก่งมาก'
            : 'เธออยู่อันดับ 1 เก่งมาก';
    }

    // the nearest one who is really ahead, not level
    let ahead = rows.slice(0, at).reverse().find(function (row) { return row.place < me.place; });
    if (!ahead) {
        return '';
    }
    return timed
        ? 'ทำถูกอีก ' + (ahead.value - me.value) + ' ข้อ จะทันอันดับ ' + ahead.place
        : 'เร็วขึ้นอีก ' + (Math.floor(me.value / 1000) - Math.floor(ahead.value / 1000)) + ' วินาที จะทันอันดับ ' + ahead.place;
}

// The same colour for the same name every time, so a child learns to spot it.
const SPEED_QUIZ_FACES = ['--green', '--orange', '--purple', '--pink', '--teal', '--blue', '--brown', '--indigo'];

function speedQuizFaceColour(name) {
    let sum = Array.from(name).reduce(function (total, letter) {
        return (total * 31 + letter.codePointAt(0)) % 9973;
    }, 7);
    return 'var(' + SPEED_QUIZ_FACES[sum % SPEED_QUIZ_FACES.length] + ')';
}

// What was last shown, to tell when the child has moved up.
let speedQuizRankingShown = { drill: '', names: [] };
const SPEED_QUIZ_OPEN_PLACES = 3;

function speedQuizRankRow(row) {
    // names were typed by other people, so they only ever go in as text
    return $('<li class="sq-rank">')
        .toggleClass('is-me', row.is_me)
        .attr('data-place', row.place)
        .append(
            $('<b class="sq-rank-place">').text(row.place),
            speedQuizFace(row.username),
            $('<span class="sq-rank-name">').text(row.username),
            $('<span class="sq-rank-value">').text(formatSpeedQuizBest(row.value))
        );
}

function speedQuizOpenRow(place) {
    return $('<li class="sq-rank is-open">').attr('data-place', place).append(
        $('<b class="sq-rank-place">').text(place),
        $('<span class="sq-rank-face" aria-hidden="true">').text('?'),
        $('<span class="sq-rank-name">').text('ยังว่าง')
    );
}

// Rows start where they were and slide to where they are now: the child climbs
// past the others, who each step down.
function slideSpeedQuizRanks($rows, before) {
    let step = $rows.length > 1 ? $rows[1].offsetTop - $rows[0].offsetTop : 0;

    $rows.each(function (now) {
        let was = before.indexOf($(this).find('.sq-rank-name').text());
        // a name that was not on the list comes in from below it
        let moved = (was === -1 ? before.length : was) - now;
        if (moved && this.animate) {
            this.animate(
                [{ transform: 'translateY(' + moved * step + 'px)' }, { transform: 'none' }],
                { duration: 900, delay: 350, easing: 'cubic-bezier(.32, .72, 0, 1)', fill: 'backwards' }
            );
        }
    });
}

function renderSpeedQuizRanking(rows) {
    let timed = speedQuizObj.kind === 'timed';
    let drill = SPEED_QUIZ_MODE_NAMES[speedQuizObj.mode] + ' ' +
        (timed ? '1 นาที' : speedQuizObj.size + ' ข้อ') +
        (speedQuizObj.answer === 'choice' ? ' แบบ 3 ตัวเลือก' : ' แบบพิมพ์คำตอบ');
    let names = rows.map(function (row) { return row.username; });
    let before = speedQuizRankingShown;
    let me = rows.findIndex(function (row) { return row.is_me; });

    let $rows = rows.map(function (row, i) {
        // the list jumps from the first five to around the child
        return speedQuizRankRow(row).toggleClass('is-after-gap', i === 5 && row.place > rows[4].place + 1);
    });
    for (let place = rows.length + 1; place <= SPEED_QUIZ_OPEN_PLACES; place++) {
        $rows.push(speedQuizOpenRow(place));
    }

    $('#speedQuizRankingDrill').text(drill);
    $('#speedQuizRanks').empty().append($rows);
    $('#speedQuizRankingNote').text(speedQuizRankingNote(rows));

    if (me !== -1 && before.drill === drill && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        let was = before.names.indexOf(names[me]);
        if (was === -1 || was > me) {
            slideSpeedQuizRanks($('#speedQuizRanks .sq-rank').slice(0, rows.length), before.names);
        }
    }
    speedQuizRankingShown = { drill: drill, names: names };
}

/* ---------- the drill chosen last time ---------- */

const SPEED_QUIZ_CHOICES_KEY = 'speedQuizChoices';
const SPEED_QUIZ_PICKERS = { mode: '#speedQuizModePicker', kind: '#speedQuizKindPicker', size: '#speedQuizSizePicker', layout: '#speedQuizLayoutPicker', answer: '#speedQuizAnswerPicker' };

function saveSpeedQuizChoices() {
    try {
        localStorage.setItem(SPEED_QUIZ_CHOICES_KEY, JSON.stringify({
            mode: speedQuizObj.mode, kind: speedQuizObj.kind, size: speedQuizObj.size, layout: speedQuizObj.layout, answer: speedQuizObj.answer,
        }));
    } catch (e) {
        // private browsing: the choices last until the page is closed
    }
}

function restoreSpeedQuizChoices() {
    let saved = null;
    try {
        saved = JSON.parse(localStorage.getItem(SPEED_QUIZ_CHOICES_KEY));
    } catch (e) {
        // unreadable: start from the usual choices
    }

    Object.keys(SPEED_QUIZ_PICKERS).forEach(function (choice) {
        let $buttons = $(SPEED_QUIZ_PICKERS[choice] + ' .mode-btn');
        // only something the page still offers
        let $btn = $buttons.filter(function () { return saved && $(this).data(choice) === saved[choice]; });
        if ($btn.length) {
            $buttons.removeClass('active');
            $btn.addClass('active');
            speedQuizObj[choice] = saved[choice];
        }
    });
    applySpeedQuizKindUI();
}

restoreSpeedQuizChoices();
loadSpeedQuizBestTime();
loadSpeedQuizRanking();
