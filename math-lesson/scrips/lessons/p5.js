// ป.5, the lessons that run on the shared page. The rest of ป.5 is older and has
// a folder of its own for each lesson.

// Two lines and one that cuts across them, drawn to scale. Every direction is in
// degrees up from the right, so the angles a child is asked about are the real ones.
//
//        1 | 2           3, 4, 5 and 6 are inside the two lines
//     -----P-----        3 and 6 are มุมแย้ง, and so are 4 and 5
//        3 | 4           3 and 5 are inside on the same side, and so are 4 and 6
//        5 | 6
//     -----Q-----
//        7 | 8
const CROSSING = { width: 300, height: 200, topY: 58, bottomY: 142, tail: 52, edge: 16 };

function crossingAngles(top, bottom, cut) {
    let at = function (line) {
        return [[cut, line + 180], [line, cut], [line + 180, cut + 180], [cut + 180, line + 360]];
    };
    return at(top).concat(at(bottom));
}

function crossingPoint(from, degrees, length) {
    let radians = degrees * Math.PI / 180;
    return { x: from.x + length * Math.cos(radians), y: from.y - length * Math.sin(radians) };
}

// `marks` is { angle number: text to write in it }; a mark with an arc is
// { text, arc: true }. `isParallel` puts the matching arrows on the two lines.
function crossingFigure(top, bottom, cut, marks, isParallel, label) {
    let half = (CROSSING.bottomY - CROSSING.topY) / 2, slope = Math.tan(cut * Math.PI / 180);
    let points = [
        { x: CROSSING.width / 2 + half / slope, y: CROSSING.topY },
        { x: CROSSING.width / 2 - half / slope, y: CROSSING.bottomY },
    ];
    let angles = crossingAngles(top, bottom, cut);

    let lines = [top, bottom].map(function (degrees, index) {
        let point = points[index], rise = Math.tan(degrees * Math.PI / 180);
        let heightAt = function (x) { return point.y - (x - point.x) * rise; };
        let right = CROSSING.width - CROSSING.edge, arrow = { x: right - 22, y: heightAt(right - 22) };
        let back = [150, 210].map(function (turn) { return crossingPoint(arrow, degrees + turn, 10); });

        return `<line class="figure-line" x1="${CROSSING.edge}" y1="${heightAt(CROSSING.edge)}" x2="${right}" y2="${heightAt(right)}"/>`
            + (isParallel ? `<path class="figure-parallel" d="M ${back[0].x} ${back[0].y} L ${arrow.x} ${arrow.y} L ${back[1].x} ${back[1].y}"/>` : '');
    }).join('');

    let from = crossingPoint(points[0], cut, CROSSING.tail), to = crossingPoint(points[1], cut + 180, CROSSING.tail);
    let arcs = '', texts = '';

    Object.keys(marks).forEach(function (number) {
        let mark = marks[number], angle = angles[number - 1], point = points[number > 4 ? 1 : 0];
        let middle = crossingPoint(point, (angle[0] + angle[1]) / 2, mark.arc ? 37 : 21);

        if (mark.arc) {
            let start = crossingPoint(point, angle[0], 20), end = crossingPoint(point, angle[1], 20);
            arcs += `<path class="figure-arc" d="M ${point.x} ${point.y} L ${start.x} ${start.y} A 20 20 0 0 0 ${end.x} ${end.y} Z"/>`;
        }
        texts += `<text class="figure-text figure-mark" text-anchor="middle" x="${middle.x}" y="${middle.y + 5}">${mark.arc ? mark.text : mark}</text>`;
    });

    return `<svg viewBox="0 0 ${CROSSING.width} ${CROSSING.height}" width="${CROSSING.width}" height="${CROSSING.height}" role="img" aria-label="${label}">
        ${arcs}${lines}
        <line class="figure-line figure-cut" x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}"/>
        ${texts}
    </svg>`;
}

const ALTERNATE_PAIRS = [[3, 6], [4, 5]];
const SAME_SIDE_PAIRS = [[3, 5], [4, 6]];
const INSIDE_ANGLES = [3, 4, 5, 6];
const OUTSIDE_ANGLES = [1, 2, 7, 8];
const SAME_SIDE_NAME = 'มุมภายในที่อยู่บนข้างเดียวกันของเส้นตัดขวาง';

function numberedCrossing(top, bottom, cut, isParallel) {
    let marks = {};
    for (let number = 1; number <= 8; number++) {
        marks[number] = String(number);
    }
    return crossingFigure(top, bottom, cut, marks, isParallel, 'เส้นตัดขวางตัดเส้นตรงสองเส้น มีมุมหมายเลข 1 ถึง 8');
}

// far enough from upright and from flat for every angle to have room for its number
function randomCut() {
    return pickOne([randomInt(55, 80), randomInt(100, 125)]);
}

/* ---------- parallel or perpendicular ---------- */

function twoLinesFigure(first, second, isApart) {
    let line = function (degrees, x, y, length) {
        let from = crossingPoint({ x: x, y: y }, degrees + 180, length), to = crossingPoint({ x: x, y: y }, degrees, length);
        return `<line class="figure-line" x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}"/>`;
    };
    let gap = isApart ? 32 : 0;
    let above = crossingPoint({ x: 150, y: 100 }, first + 90, gap), below = crossingPoint({ x: 150, y: 100 }, first + 270, gap);

    return `<svg viewBox="0 0 300 200" width="300" height="200" role="img" aria-label="เส้นตรงสองเส้น">
        ${line(first, above.x, above.y, 80)}${line(second, below.x, below.y, 80)}
    </svg>`;
}

const LINE_KINDS = ['ขนานกัน', 'ตั้งฉากกัน', 'ไม่ขนานกันและไม่ตั้งฉากกัน'];

function linesQuestion() {
    let first = randomInt(0, 11) * 15, kind = pickOne(LINE_KINDS);
    let ask = function (second, isApart) {
        return { text: 'เส้นตรงสองเส้นในรูปนี้เป็นอย่างไร', figure: twoLinesFigure(first, second, isApart), answer: kind, choices: LINE_KINDS };
    };

    if (kind === 'ขนานกัน') {
        return ask(first, true);
    }
    if (kind === 'ตั้งฉากกัน') {
        return ask(first + 90, false);
    }
    // leaning together without meeting is what gets taken for parallel
    return Math.random() < 0.5
        ? ask(first + pickOne([-1, 1]) * randomInt(14, 20), true)
        : ask(first + pickOne([-1, 1]) * randomInt(35, 60), false);
}

function lineSymbolQuestion() {
    let names = pickOne([['กข', 'คง'], ['AB', 'CD'], ['PQ', 'RS']]);
    let isParallel = Math.random() < 0.5;

    return {
        text: `เส้นตรง ${names[0]} ${isParallel ? 'ขนาน' : 'ตั้งฉาก'}กับเส้นตรง ${names[1]} ใช้สัญลักษณ์ใด`,
        answer: isParallel ? '//' : '⊥',
        choices: ['//', '⊥', '='],
    };
}

function lineGapQuestion() {
    let first = randomInt(2, 9), isParallel = Math.random() < 0.5;
    let second = isParallel ? first : first + pickOne([-1, 1]);

    return {
        text: `เส้นตรงสองเส้น วัดระยะห่างที่จุดหนึ่งได้ ${first} ซม. วัดอีกจุดหนึ่งได้ ${second} ซม. เส้นตรงสองเส้นนี้ขนานกันหรือไม่`,
        answer: isParallel ? 'ขนานกัน' : 'ไม่ขนานกัน',
        choices: ['ขนานกัน', 'ไม่ขนานกัน'],
    };
}

/* ---------- the names of the angles ---------- */

function anglePairQuestion() {
    let isAlternate = Math.random() < 0.5;
    let pair = shuffleList(pickOne(isAlternate ? ALTERNATE_PAIRS : SAME_SIDE_PAIRS));
    let tilt = randomInt(-6, 6);

    return {
        text: `มุม ${pair[0]} กับมุม ${pair[1]} เป็นมุมคู่ใด`,
        figure: numberedCrossing(tilt, randomInt(-6, 6), randomCut()),
        answer: isAlternate ? 'มุมแย้ง' : SAME_SIDE_NAME,
        choices: ['มุมแย้ง', SAME_SIDE_NAME],
    };
}

function anglePartnerQuestion() {
    let isAlternate = Math.random() < 0.5;
    let pair = shuffleList(pickOne(isAlternate ? ALTERNATE_PAIRS : SAME_SIDE_PAIRS));
    let others = shuffleList([1, 2, 3, 4, 5, 6, 7, 8].filter(function (number) { return pair.indexOf(number) === -1; })).slice(0, 3);

    return {
        text: isAlternate
            ? `มุมใดเป็นมุมแย้งกับมุม ${pair[0]}`
            : `มุมใดเป็นมุมภายในที่อยู่บนข้างเดียวกันของเส้นตัดขวางกับมุม ${pair[0]}`,
        figure: numberedCrossing(randomInt(-6, 6), randomInt(-6, 6), randomCut()),
        answer: `มุม ${pair[1]}`,
        choices: others.concat(pair[1]).sort().map(function (number) { return `มุม ${number}`; }),
    };
}

function insideAngleQuestion() {
    let isInside = Math.random() < 0.5;
    let answer = pickOne(isInside ? INSIDE_ANGLES : OUTSIDE_ANGLES);
    let wrong = shuffleList(isInside ? OUTSIDE_ANGLES : INSIDE_ANGLES).slice(0, 3);

    return {
        text: `มุมใดเป็นมุมภาย${isInside ? 'ใน' : 'นอก'}`,
        figure: numberedCrossing(randomInt(-6, 6), randomInt(-6, 6), randomCut()),
        answer: `มุม ${answer}`,
        choices: wrong.concat(answer).sort().map(function (number) { return `มุม ${number}`; }),
    };
}

/* ---------- the sizes of the angles ---------- */

function insideAngleSize(number, line, cut) {
    return number === 3 || number === 6 ? cut - line : 180 - (cut - line);
}

function angleSizeQuestion() {
    let tilt = randomInt(-6, 6), cut = randomCut();
    let pair = shuffleList(pickOne(ALTERNATE_PAIRS.concat(SAME_SIDE_PAIRS)));
    let marks = {};

    marks[pair[0]] = { text: insideAngleSize(pair[0], tilt, cut) + '°', arc: true };
    marks[pair[1]] = { text: '?', arc: true };

    return {
        text: 'เส้นตรงสองเส้นนี้ขนานกัน มุมที่มีเครื่องหมาย ? มีขนาดกี่องศา',
        figure: crossingFigure(tilt, tilt, cut, marks, true, `เส้นตัดขวางตัดเส้นขนาน มุมหนึ่งมีขนาด ${marks[pair[0]].text}`),
        answer: insideAngleSize(pair[1], tilt, cut),
        unit: 'องศา',
    };
}

function isParallelQuestion() {
    let isParallel = Math.random() < 0.5;
    let top = randomInt(-6, 6), bottom = isParallel ? top : top + pickOne([-1, 1]) * randomInt(5, 9);
    let cut = randomCut();
    let pair = pickOne(ALTERNATE_PAIRS.concat(SAME_SIDE_PAIRS));
    let marks = {};

    marks[pair[0]] = { text: insideAngleSize(pair[0], top, cut) + '°', arc: true };
    marks[pair[1]] = { text: insideAngleSize(pair[1], bottom, cut) + '°', arc: true };

    return {
        text: 'ดูจากขนาดของมุม เส้นตรงสองเส้นนี้ขนานกันหรือไม่',
        figure: crossingFigure(top, bottom, cut, marks, false, `เส้นตัดขวางตัดเส้นตรงสองเส้น มุมสองมุมมีขนาด ${marks[pair[0]].text} และ ${marks[pair[1]].text}`),
        answer: isParallel ? 'ขนานกัน' : 'ไม่ขนานกัน',
        choices: ['ขนานกัน', 'ไม่ขนานกัน'],
    };
}

function shownAngles(first, firstText, second, secondText) {
    let marks = {};
    marks[first] = { text: firstText, arc: true };
    marks[second] = { text: secondText, arc: true };
    return crossingFigure(0, 0, 65, marks, true, `เส้นตัดขวางตัดเส้นขนาน มีมุม ${firstText} และ ${secondText}`);
}

addLessons('p5', [
    {
        id: 'p5parallel', menu: 'เส้นขนานและมุม', title: 'เส้นขนานและมุม (ป.5)', label: 'เส้นขนานและมุม (ป.5)',
        intro: 'รู้จักเส้นขนาน เส้นตั้งฉาก มุมแย้ง และหาขนาดของมุม', icon: 'bi-hash', op: 'angle',
        modes: [
            { label: 'ขนาน / ตั้งฉาก', build: function () { return pickOne([linesQuestion, linesQuestion, linesQuestion, lineSymbolQuestion, lineGapQuestion])(); } },
            { label: 'ชื่อของมุม', build: function () { return pickOne([anglePairQuestion, anglePartnerQuestion, insideAngleQuestion])(); } },
            { label: 'หาขนาดมุม', build: angleSizeQuestion },
            { label: 'ขนานกันไหม', build: isParallelQuestion },
        ],
        learn: [{
            label: 'ขนาน / ตั้งฉาก',
            title: 'ดูเส้นตรงสองเส้น',
            steps: [
                { say: '<strong>เส้นขนาน</strong> อยู่ห่างกันเท่ากันตลอด ต่อให้ยาวแค่ไหนก็ไม่ตัดกัน ใช้สัญลักษณ์ //', show: twoLinesFigure(0, 0, true) },
                { say: '<strong>เส้นตั้งฉาก</strong> ตัดกันเป็นมุมฉาก 90 องศา ใช้สัญลักษณ์ ⊥', show: twoLinesFigure(0, 90, false) },
                { say: 'สองเส้นนี้ยังไม่ตัดกัน แต่ด้านหนึ่งชิดกว่าอีกด้าน ถ้าลากต่อจะตัดกัน จึง<strong>ไม่ขนาน</strong>', show: twoLinesFigure(0, 16, true) },
            ],
        }, {
            label: 'ชื่อของมุม',
            title: 'เส้นตัดขวางตัดเส้นตรงสองเส้น',
            steps: [
                { say: 'เส้นที่ตัดเส้นตรงทั้งสองเรียกว่า<strong>เส้นตัดขวาง</strong> ทำให้เกิดมุม 8 มุม', show: numberedCrossing(0, 0, 65) },
                { say: 'มุม 3, 4, 5, 6 อยู่ระหว่างเส้นตรงสองเส้น เรียกว่า<strong>มุมภายใน</strong> ส่วน 1, 2, 7, 8 เป็น<strong>มุมภายนอก</strong>', show: crossingFigure(0, 0, 65, { 3: '3', 4: '4', 5: '5', 6: '6' }, false, 'มุมภายใน 3, 4, 5 และ 6') },
                { say: '<strong>มุมแย้ง</strong> คือมุมภายในคนละเส้น ที่อยู่คนละข้างของเส้นตัดขวาง ลากต่อกันเหมือนตัว Z', show: shownAngles(4, '4', 5, '5') },
                { say: '<strong>มุมภายในที่อยู่บนข้างเดียวกันของเส้นตัดขวาง</strong> คือมุมภายในคนละเส้น ที่อยู่ข้างเดียวกัน', show: shownAngles(4, '4', 6, '6') },
            ],
        }, {
            label: 'หาขนาดมุม',
            title: 'เมื่อเส้นตรงสองเส้นขนานกัน',
            steps: [
                { say: 'ลูกศรบนเส้นบอกว่าสองเส้นนี้ขนานกัน <strong>มุมแย้งมีขนาดเท่ากัน</strong>', show: shownAngles(3, '65°', 6, '65°') },
                { say: '<strong>มุมภายในที่อยู่บนข้างเดียวกัน รวมกันได้ 180 องศา</strong>', show: shownAngles(4, '115°', 6, '?') },
                { say: 'เอา 180 ตั้ง ลบด้วยมุมที่รู้', show: learnLines(['180 − 115 = 65', '<strong>ตอบ 65 องศา</strong>']) },
            ],
        }, {
            label: 'ขนานกันไหม',
            title: 'ใช้มุมตรวจว่าขนานกันหรือไม่',
            steps: [
                { say: 'ถ้ารู้มุมแย้ง ให้ดูว่า<strong>เท่ากันไหม</strong> เท่ากันคือขนาน', show: learnLines(['70° กับ 70° → ขนานกัน', '70° กับ 76° → ไม่ขนานกัน']) },
                { say: 'ถ้ารู้มุมภายในข้างเดียวกัน ให้ดูว่า<strong>รวมกันได้ 180 ไหม</strong>', show: learnLines(['70 + 110 = 180 → ขนานกัน', '70 + 104 = 174 → ไม่ขนานกัน']) },
            ],
        }],
    },
    // shapes come after lines and angles in the ป.5 book
    { moved: 'menu_p5_quadrilateral' },
    { moved: 'menu_p5_quadarea' },
    { moved: 'menu_p5_prism' },
    { moved: 'menu_p5_linegraph' },
    { moved: 'menu_p5_barwrite' },
    { moved: 'menu_p5_wordproblem' },
]);
