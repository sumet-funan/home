// The first page, for finding a lesson: a search box over every grade, then the child's
// own grade as cards in five groups. The sidebar stays the one list of lessons;
// this page reads it, so a lesson added to the menu turns up here by itself.

const FINDER_GRADES = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'];
const FINDER_GRADE_KEY = 'finderGrade';
const FINDER_RECENT_SHOWN = 3;

const FINDER_CATEGORIES = [
    { id: 'number', name: 'จำนวน', ops: ['placevalue', 'compare', 'pattern', 'decimal', 'percentage', 'fraction', 'mixednumber', 'gcflcm'] },
    { id: 'calc', name: 'บวก ลบ คูณ หาร', ops: ['plus', 'minus', 'multiply', 'divide', 'numberbond', 'average'] },
    { id: 'problem', name: 'โจทย์ปัญหา', ops: ['wordproblem'] },
    { id: 'measure', name: 'วัดและรูปทรง', ops: ['length', 'weight', 'capacity', 'time', 'money', 'angle', 'shape', 'geometry', 'volume'] },
    { id: 'chart', name: 'กราฟและตาราง', ops: ['barchart'] },
];

// Lessons whose colour in the menu says something else than where they belong.
const FINDER_CATEGORY_OF = {
    p3fractionsum: 'calc', p4fractionsum: 'calc', p4decimalsum: 'calc', p6fractionops: 'calc', p6decimal: 'calc',
    p6factor: 'problem', p5average: 'chart',
};

// What a child may call a lesson, by what its name says: [name, other words].
// Add words here as children turn out to use them.
const FINDER_WORDS = [
    [/^เวลา/, 'นาฬิกา โมง นาที ชั่วโมง ดูนาฬิกา วัน เดือน ปฏิทิน'],
    [/น้ำหนัก/, 'ตาชั่ง ชั่ง กิโล กิโลกรัม กรัม ขีด หนัก เบา'],
    [/ความยาว/, 'ไม้บรรทัด เมตร เซนติเมตร กิโลเมตร วัด สั้น ยาว สูง'],
    [/ความจุ/, 'ลิตร มิลลิลิตร ตวง น้ำ ถ้วยตวง'],
    [/หน่วยปริมาตร/, 'แปลงหน่วย เปลี่ยนหน่วย ลบ.ซม. ลบ.ม. มล. ซีซี ลูกบาศก์เซนติเมตร ลูกบาศก์เมตร'],
    [/^ปริมาตร$|ปริซึม|สามมิติ/, 'ลูกบาศก์ กล่อง ทรงสี่เหลี่ยม ลูกบาศก์เซนติเมตร'],
    [/สามมิติ/, 'ทรงกลม ทรงกระบอก กรวย พีระมิด'],
    [/^เงิน/, 'บาท สตางค์ เหรียญ ธนบัตร แบงก์ ซื้อของ เงินทอน ทอนเงิน'],
    [/^มุม/, 'องศา ไม้โปร โพรแทรกเตอร์ โปรแทรกเตอร์ มุมฉาก มุมแหลม มุมป้าน'],
    [/เส้นขนาน/, 'มุมแย้ง มุมภายใน มุมภายนอก เส้นตัดขวาง เส้นตั้งฉาก เส้นตรง องศา'],
    [/บวก/, 'เลขบวก บวกเลข ผลบวก รวม'],
    [/ลบ/, 'เลขลบ ลบเลข ผลลบ เหลือ'],
    [/คูณ/, 'สูตรคูณ แม่สูตรคูณ คูณเลข ผลคูณ ท่องสูตรคูณ'],
    [/หาร/, 'หารเลข ผลหาร แบ่ง หารยาว เศษ'],
    [/ระคน/, 'หลายขั้นตอน วงเล็บ'],
    [/เศษส่วน|จำนวนคละ/, 'เศษ ส่วน ครึ่ง'],
    [/ทศนิยม/, 'จุดทศนิยม จุด'],
    [/ร้อยละ/, 'เปอร์เซ็นต์ เปอร์เซนต์ % ลดราคา กำไร ขาดทุน'],
    [/แผนภูมิ|กราฟ|ตาราง/, 'กราฟ แผนภูมิ ตาราง ข้อมูล ชาร์ต'],
    [/แผนภูมิรูปภาพ/, 'นับรูป'],
    [/รูปเรขาคณิต|รูปหลายเหลี่ยม/, 'รูปทรง สามเหลี่ยม สี่เหลี่ยม วงกลม'],
    [/สี่เหลี่ยม/, 'จัตุรัส ผืนผ้า'],
    [/สี่เหลี่ยมมุมฉาก|พื้นที่|หลายเหลี่ยม$|^วงกลม|รูปสามเหลี่ยม/, 'พื้นที่ รอบรูป ความยาวรอบรูป'],
    [/สมมาตร/, 'พับครึ่ง กระจก'],
    [/โจทย์/, 'โจทย์เลข แก้โจทย์ โจทย์ปัญหา'],
    [/^จำนวน(?!คละ)|หลักหน่วย/, 'นับเลข ตัวเลข เลข หลักหน่วย หลักสิบ หลักร้อย ค่าประจำหลัก'],
    [/เปรียบเทียบ/, 'มากกว่า น้อยกว่า เท่ากับ เครื่องหมาย เรียงลำดับ'],
    [/ประมาณ/, 'ค่าประมาณ ใกล้เคียง ปัดเลข'],
    [/แบบรูป/, 'ลำดับ แพทเทิร์น อนุกรม'],
    [/คู่จำนวน/, 'แยกจำนวน จับคู่'],
    [/ไม่ทราบค่า/, 'สมการ ช่องว่าง หาค่า'],
    [/ห\.ร\.ม\./, 'ตัวประกอบ หารร่วมมาก คูณร่วมน้อย'],
    [/ไตรยางศ์|อัตราส่วน/, 'สัดส่วน เทียบ มาตราส่วน แผนที่'],
    [/เฉลี่ย/, 'หาค่าเฉลี่ย'],
];

var finderState = { grade: null, profileGrade: '', query: '', stats: [], owner: null };

function finderGradeLabel(grade) {
    return 'ป.' + grade.slice(1);
}

function finderLessonId(menuId) {
    return menuId.replace('menu_', '').replace('_', '');
}

function finderCategory(id, op) {
    if (FINDER_CATEGORY_OF[id]) {
        return FINDER_CATEGORY_OF[id];
    }
    let found = FINDER_CATEGORIES.filter(function (category) { return category.ops.indexOf(op) !== -1; })[0];
    return found ? found.id : 'number';
}

// Every lesson in menu order. An extra one goes to the grade it was written for.
// Not by .collapse: a group has another class while it is sliding open.
function finderLessons() {
    return $('#list-tab .nav-group-items .nav-menu-item').map(function () {
        let group = $(this).closest('.nav-group-items').attr('id').replace('group-', '');
        let id = finderLessonId(this.id);
        let op = $(this).data('op');
        let isExtra = group === 'extra';

        return {
            id: id,
            menuId: this.id,
            name: $(this).find('span').first().text(),
            icon: $(this).find('i').attr('class'),
            op: op,
            grade: isExtra ? id.slice(0, 2) : group,
            isExtra: isExtra,
            category: finderCategory(id, op),
        };
    }).get();
}

/* ---------- search ---------- */

// Spaces, commas and the dots of "ห.ร.ม." never decide whether a word matches.
function finderPlain(text) {
    return text.normalize('NFC').toLowerCase().replace(/ํา/g, 'ำ').replace(/[\s.,/]/g, '');
}

// The same without tone marks, and with ำ as า, for a child who leaves one out.
function finderLoose(text) {
    return finderPlain(text).replace(/[็-์]/g, '').replace(/ำ/g, 'า');
}

function finderHas(words, part, clean) {
    let wanted = clean(part);
    return words.some(function (word) {
        let at = clean(word).indexOf(wanted);
        // a single letter is in nearly every word, so it has to start one
        return wanted.length === 1 ? at === 0 : at !== -1;
    });
}

// 0 for a lesson with it in its name, 1 for a word it also goes by, 2 for either
// with the tone marks left out, and -1 for none.
function finderRank(lesson, parts) {
    let grade = finderPlain(finderGradeLabel(lesson.grade));
    let asked = parts.filter(function (part) { return finderPlain(part) !== grade; });
    let names = [lesson.name].concat(lesson.name.split(/[\s/]+/));
    let words = names.concat(FINDER_WORDS.reduce(function (all, entry) {
        return entry[0].test(lesson.name) ? all.concat(entry[1].split(' ')) : all;
    }, []));
    let every = function (list, clean) {
        return asked.every(function (part) { return finderHas(list, part, clean); });
    };

    return every(names, finderPlain) ? 0 : every(words, finderPlain) ? 1 : every(words, finderLoose) ? 2 : -1;
}

function finderSearch(query) {
    // "ป. 5" is one word
    let parts = query.replace(/ป\.?\s*([1-6๑-๖])/g, function (all, digit) {
        let at = '๑๒๓๔๕๖'.indexOf(digit);
        return ' ป.' + (at === -1 ? digit : at + 1) + ' ';
    }).split(/\s+/).filter(function (part) { return finderPlain(part); });
    let grades = parts.filter(function (part) { return /^ป\.[1-6]$/.test(part); });
    let mine = finderState.grade ? +finderState.grade.slice(1) : 1;
    let distance = function (lesson) { return Math.abs(+lesson.grade.slice(1) - mine); };

    if (!parts.length) {
        return [];
    }

    let found = finderLessons().map(function (lesson, position) {
        return Object.assign(lesson, { rank: finderRank(lesson, parts), position: position });
    }).filter(function (lesson) {
        return lesson.rank !== -1 && (!grades.length || grades.indexOf(finderGradeLabel(lesson.grade)) !== -1);
    });
    let hasExact = found.some(function (lesson) { return lesson.rank < 2; });

    return found.filter(function (lesson) { return !hasExact || lesson.rank < 2; }).sort(function (a, b) {
        return a.rank - b.rank || distance(a) - distance(b) || a.position - b.position;
    });
}

/* ---------- drawing ---------- */

function finderStatsById() {
    let byId = {};
    finderState.stats.forEach(function (row) { byId[row.lesson_id] = row; });
    return byId;
}

function finderCard(lesson, byId, showGrade) {
    let stats = byId[lesson.id] || null;
    let stage = lessonStage(stats);
    let tags = (showGrade ? `<span class="finder-tag">${finderGradeLabel(lesson.grade)}</span>` : '') +
        (lesson.isExtra ? '<span class="finder-tag is-extra">เสริม</span>' : '');
    // a guest's answers are not kept, so there is no stage to show
    let status = currentUserId
        ? `<span class="finder-stage is-${stage}"><i class="bi ${LESSON_STAGES[stage].icon}"></i> ${LESSON_STAGES[stage].label}</span>`
        : '';

    return `<button type="button" class="finder-card" data-menu-id="${lesson.menuId}"
            style="--accent: var(--${lesson.op}); --accent-bg: var(--${lesson.op}-bg)">
        <span class="finder-icon"><i class="${lesson.icon}"></i></span>
        <span class="finder-card-text">
            <span class="finder-name">${escapeLessonText(lesson.name)}</span>
            ${tags || status ? `<span class="finder-meta">${tags}${status}</span>` : ''}
        </span>
    </button>`;
}

function finderSection(title, lessons, byId, showGrade) {
    return `<section class="finder-section">
        <h3>${title}</h3>
        <div class="finder-grid">${lessons.map(function (lesson) { return finderCard(lesson, byId, showGrade); }).join('')}</div>
    </section>`;
}

function finderRecent(byId) {
    return finderLessons()
        .filter(function (lesson) { return byId[lesson.id] && byId[lesson.id].last_practiced_at; })
        .sort(function (a, b) {
            return new Date(byId[b.id].last_practiced_at) - new Date(byId[a.id].last_practiced_at);
        })
        .slice(0, FINDER_RECENT_SHOWN);
}

function finderGradeSections(byId) {
    let lessons = finderLessons().filter(function (lesson) { return lesson.grade === finderState.grade; });

    return FINDER_CATEGORIES.map(function (category) {
        let inside = lessons.filter(function (lesson) { return lesson.category === category.id; });
        return inside.length ? finderSection(category.name, inside, byId, false) : '';
    }).join('');
}

function renderFinder() {
    let byId = finderStatsById();
    let query = finderState.query.trim();
    let html = '';

    $('#finderGradePicker .mode-btn').removeClass('active').attr('aria-pressed', 'false');
    if (finderState.grade) {
        $(`#finderGradePicker [data-grade="${finderState.grade}"]`).addClass('active').attr('aria-pressed', 'true');
    }
    $('#finderClearBtn').toggle(!!finderState.query);
    $('#finderGradeRow').toggleClass('is-asking', !finderState.grade);
    $('#homeQuizBtn').toggle(!query);

    if (query) {
        let found = finderSearch(query);
        $('#finderStatus').text(found.length ? `พบ ${found.length} บท` : `ไม่พบบทเรียน "${query}" ลองคำอื่น หรือเลือกจากด้านล่าง`);
        if (found.length) {
            $('#finderGradeRow').hide();
            $('#finderResults').html(`<div class="finder-grid">${found.map(function (lesson) { return finderCard(lesson, byId, true); }).join('')}</div>`);
            return;
        }
    } else {
        $('#finderStatus').text('');
        let recent = finderRecent(byId);
        html = recent.length ? finderSection('เพิ่งฝึก', recent, byId, true) : '';
    }

    $('#finderGradeRow').show();
    $('#finderRecent').html(html);
    $('#finderResults').html(finderState.grade ? finderGradeSections(byId) : '');
}

/* ---------- opening it ---------- */

// The profile's grade, or the one last picked on this device.
function finderStartGrade() {
    let saved = null;
    try {
        saved = localStorage.getItem(FINDER_GRADE_KEY);
    } catch (e) {
        // private browsing: ask again next time
    }
    return [menuGradeApplied, saved].filter(function (grade) { return FINDER_GRADES.indexOf(grade) !== -1; })[0] || null;
}

function openFinder() {
    let owner = currentUserId;

    // a grade changed in the profile replaces the one picked here
    if (finderState.profileGrade !== menuGradeApplied) {
        finderState.profileGrade = menuGradeApplied;
        finderState.grade = null;
    }
    finderState.grade = finderState.grade || finderStartGrade();
    renderFinder();
    fetchLessonStats('all').then(function (stats) {
        if (currentUserId === owner) {
            finderState.stats = stats || [];
            renderFinder();
        }
    });
}

function showFinder() {
    bootstrap.Tab.getOrCreateInstance(document.getElementById('menu_finder')).show();
}

$(document).on('shown.bs.tab', '#menu_finder', openFinder);
$('#homeQuizBtn').on('click', function () {
    bootstrap.Tab.getOrCreateInstance(document.getElementById('menu_speedquiz')).show();
});
$(document).on('click', '.finder-back', showFinder);

$('#finderSearch').on('input', function () {
    finderState.query = $(this).val();
    renderFinder();
}).on('keydown', function (e) {
    // the keyboard covers half an iPad, so enter puts it away
    if (e.key === 'Enter' && !e.originalEvent.isComposing) {
        this.blur();
    }
});

$('#finderClearBtn').on('click', function () {
    finderState.query = '';
    $('#finderSearch').val('').trigger('focus');
    renderFinder();
});

$('#finderGradePicker').on('click', '.mode-btn', function () {
    finderState.grade = $(this).data('grade');
    if (FINDER_GRADES.indexOf(menuGradeApplied) === -1) {
        try {
            localStorage.setItem(FINDER_GRADE_KEY, finderState.grade);
        } catch (e) {
            // private browsing: it lasts until the page is closed
        }
    }
    renderFinder();
});

$('#content_finder').on('click', '.finder-card', function () {
    bootstrap.Tab.getOrCreateInstance(document.getElementById($(this).data('menu-id'))).show();
});

// The next child on this device starts from their own grade and their own work.
supabaseClient.auth.onAuthStateChange(function (event, session) {
    let owner = session ? session.user.id : null;

    if (owner === finderState.owner) {
        return;
    }
    finderState = { grade: null, profileGrade: '', query: '', stats: [], owner: owner };
    $('#finderSearch').val('');
    if ($('#content_finder').hasClass('active')) {
        setTimeout(openFinder, 0);
    }
});

// The way back, at the top of every lesson.
$('#list-tab .nav-group-items .nav-menu-item').each(function () {
    $($(this).attr('href')).find('.panel-header').first().before(
        '<button type="button" class="finder-back"><i class="bi bi-search"></i> หาบทเรียนอื่น</button>'
    );
});

// It is the page the app opens on. Waiting for the session keeps a child who is
// signed in from being asked for a grade the profile already has.
supabaseClient.auth.getSession().then(openFinder).finally(function () {
    // after the scripts still to come, so nothing is tapped before it works
    $(function () { splash.leave(); });
});
