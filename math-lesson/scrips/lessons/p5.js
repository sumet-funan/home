// ป.5, the lessons that run on the shared page. The rest of ป.5 is older and has
// a folder of its own for each lesson.
//
// เส้นขนานและมุม follows the order of the สสวท. book: lines, then the line across,
// the names of the angles it makes, and what those angles say about the lines.
// Every figure is drawn to scale, so a child who measures one gets the answer.

const FIGURE_CENTRE = { x: 150, y: 130 };

// directions are in degrees, anticlockwise from the right
function pointFrom(from, degrees, length) {
    let radians = degrees * Math.PI / 180;
    return { x: from.x + length * Math.cos(radians), y: from.y - length * Math.sin(radians) };
}

function linesSvg(content, label) {
    return `<svg viewBox="0 0 300 260" width="300" height="260" role="img" aria-label="${label}">${content}</svg>`;
}

function segmentSvg(from, to, look) {
    return `<line class="${look}" x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}"/>`;
}

function chevronSvg(tip, degrees) {
    let back = [150, 210].map(function (turn) { return pointFrom(tip, degrees + turn, 9); });
    return `<path class="figure-parallel" d="M ${back[0].x} ${back[0].y} L ${tip.x} ${tip.y} L ${back[1].x} ${back[1].y}"/>`;
}

function figureName(point, text, look) {
    return `<text class="figure-text ${look || 'figure-name'}" text-anchor="middle" x="${point.x}" y="${point.y + 5}">${text}</text>`;
}

function namedPointSvg(point, name, degrees) {
    return `<circle class="figure-dot" cx="${point.x}" cy="${point.y}" r="3"/>` + figureName(pointFrom(point, degrees, 14), name);
}

// A straight line goes on both ways, so it has an arrow at each end. `side` is 1 or
// -1, for which side of it the two names go.
function straightLineSvg(centre, degrees, half, names, side) {
    let from = pointFrom(centre, degrees + 180, half), to = pointFrom(centre, degrees, half);

    return segmentSvg(from, to, 'figure-line') + chevronSvg(from, degrees + 180) + chevronSvg(to, degrees)
        + (names ? [180, 0].map(function (turn, index) {
            return namedPointSvg(pointFrom(centre, degrees + turn, half - 16), names[index], degrees + 90 * side);
        }).join('') : '');
}

function rightAngleSvg(corner, first, second) {
    let one = pointFrom(corner, first, 11), two = pointFrom(corner, second, 11);
    return `<path class="figure-square" d="M ${one.x} ${one.y} L ${one.x + two.x - corner.x} ${one.y + two.y - corner.y} L ${two.x} ${two.y}"/>`;
}

function lineNames(count) {
    let letters = pickOne(['ABCDEFGH', 'KLMNPQRS', 'กขคงจฉชซ']).split('');
    return Array.from({ length: count }, function (_, index) { return letters.slice(index * 2, index * 2 + 2); });
}

// upright, leaning, or lying on its side, so that it is not one picture to learn by heart
function randomTurn() {
    return pickOne([0, randomInt(-25, 25), 90 + randomInt(-25, 25)]);
}

/* ---------- parallel and perpendicular lines ---------- */

function twoLinesFigure(first, second, isApart, names) {
    let gap = isApart ? 34 : 0;

    return linesSvg(
        straightLineSvg(pointFrom(FIGURE_CENTRE, first + 90, gap), first, 95, names && names[0], 1)
        + straightLineSvg(pointFrom(FIGURE_CENTRE, first + 270, gap), second, 95, names && names[1], -1),
        'เส้นตรงสองเส้น');
}

function linesQuestion() {
    let first = randomInt(0, 11) * 15, names = lineNames(2), kind = randomInt(0, 2);
    let one = names[0].join(''), two = names[1].join('');
    let choices = [`${one} // ${two}`, `${one} ⊥ ${two}`, 'ไม่ขนานกันและไม่ตั้งฉากกัน'];
    let turned = [
        [first, true],
        [first + 90, false],
        // leaning together without meeting is what gets taken for parallel
        pickOne([[first + pickOne([-1, 1]) * randomInt(14, 20), true], [first + pickOne([-1, 1]) * randomInt(35, 60), false]]),
    ][kind];

    return {
        text: `เส้นตรง ${one} กับเส้นตรง ${two} เป็นอย่างไร`,
        figure: twoLinesFigure(first, turned[0], turned[1], names),
        answer: choices[kind],
        choices: choices,
    };
}

function rightAngleQuestion() {
    let degrees = Math.random() < 0.5 ? 90 : pickOne([randomInt(70, 87), randomInt(93, 130)]);

    return {
        text: `เส้นตรง PQ ตัดกับเส้นตรง MN ที่จุด O ทำให้ ${angleName('P', 'O', 'M')} มีขนาด ${degrees} องศา เส้นตรงสองเส้นนี้ตั้งฉากกันหรือไม่`,
        answer: degrees === 90 ? 'ตั้งฉากกัน' : 'ไม่ตั้งฉากกัน',
        choices: ['ตั้งฉากกัน', 'ไม่ตั้งฉากกัน'],
    };
}

function parallelPairQuestion() {
    let isUpright = Math.random() < 0.5, names = lineNames(4);
    let leans = shuffleList([-14, -7, 0, 7, 14]).slice(0, 3);
    let order = shuffleList([0, 1, 2, 3]);
    let lean = [];

    order.forEach(function (line, index) { lean[line] = leans[Math.max(0, index - 1)]; });

    let write = function (first, second) {
        return names[Math.min(first, second)].join('') + ' // ' + names[Math.max(first, second)].join('');
    };
    let pairs = [];
    for (let first = 0; first < 4; first++) {
        for (let second = first + 1; second < 4; second++) {
            pairs.push(write(first, second));
        }
    }
    let answer = write(order[0], order[1]);
    let wrong = shuffleList(pairs.filter(function (pair) { return pair !== answer; })).slice(0, 3);

    return choiceQuestion('เส้นตรงคู่ใดขนานกัน', answer, wrong, linesSvg(names.map(function (name, index) {
        return isUpright
            ? straightLineSvg({ x: 48 + index * 68, y: 130 }, 90 + lean[index], 105, name, 1)
            : straightLineSvg({ x: 150, y: 48 + index * 58 }, lean[index], 105, name, 1);
    }).join(''), 'เส้นตรงสี่เส้น'));
}

function hexagonQuestion() {
    let turn = randomInt(0, 59), side = randomInt(0, 5), letters = 'ABCDEF';
    let corners = letters.split('').map(function (_, index) { return pointFrom(FIGURE_CENTRE, turn - index * 60, 90); });
    let name = function (index) { return letters[index % 6] + letters[(index + 1) % 6]; };
    let figure = linesSvg(corners.map(function (corner, index) {
        return segmentSvg(corner, corners[(index + 1) % 6], 'figure-line') + namedPointSvg(corner, letters[index], turn - index * 60);
    }).join(''), 'รูปหกเหลี่ยม ABCDEF');

    return choiceQuestion(`ด้านใดขนานกับด้าน ${name(side)}`, name(side + 3), [name(side + 1), name(side + 2), name(side + 4)], figure);
}

/* ---------- how far apart ---------- */

const GAP_SCALE = 44;

// `gaps` in centimetres, each measured straight up from the lower line
function gapFigure(gaps, turn, parts) {
    let places = [-55, 55], bottom = pointFrom(FIGURE_CENTRE, turn - 90, 45);
    let feet = places.map(function (place) { return pointFrom(bottom, turn, place); });
    let tops = feet.map(function (foot, index) { return pointFrom(foot, turn + 90, gaps[index] * GAP_SCALE); });
    let lean = Math.atan2(tops[0].y - tops[1].y, tops[1].x - tops[0].x) * 180 / Math.PI;
    let middle = { x: (tops[0].x + tops[1].x) / 2, y: (tops[0].y + tops[1].y) / 2 };
    let shown = parts || { top: true, count: 2 };

    return linesSvg(straightLineSvg(bottom, turn, 115, ['C', 'D'], -1)
        + (shown.top ? straightLineSvg(middle, lean, 115, ['A', 'B'], 1) : '')
        + feet.slice(0, shown.count).map(function (foot, index) {
            let half = { x: (foot.x + tops[index].x) / 2, y: (foot.y + tops[index].y) / 2 };
            return segmentSvg(foot, tops[index], 'figure-dash') + rightAngleSvg(foot, turn, turn + 90)
                + (shown.top ? '' : `<circle class="figure-dot" cx="${tops[index].x}" cy="${tops[index].y}" r="3"/>`)
                + figureName(pointFrom(half, turn + 180, 25), gaps[index] + ' ซม.', 'figure-name');
        }).join(''), `เส้นตรงสองเส้น วัดระยะห่างได้ ${gaps.slice(0, shown.count).join(' ซม. และ ')} ซม.`);
}

function lineGapQuestion() {
    let first = randomInt(16, 24), isParallel = Math.random() < 0.5;
    let second = isParallel ? first : first + pickOne([-1, 1]) * randomInt(2, 4);

    return {
        text: 'วัดระยะห่าง 2 ที่ได้ดังรูป เส้นตรง AB กับเส้นตรง CD ขนานกันหรือไม่',
        figure: gapFigure([first / 10, second / 10], randomInt(-12, 12)),
        answer: isParallel ? 'ขนานกัน' : 'ไม่ขนานกัน',
        choices: ['ขนานกัน', 'ไม่ขนานกัน'],
    };
}

// the distance from a point is the straight-down one, and that is also the shortest
function pointGapFigure(height, feet, turn) {
    let scale = 26, line = pointFrom(FIGURE_CENTRE, turn - 90, height * scale / 2);
    let top = pointFrom(line, turn + 90, height * scale);

    return linesSvg(straightLineSvg(line, turn, 125, ['B', 'F'], -1)
        + feet.map(function (foot, index) {
            let point = pointFrom(line, turn, foot * scale);
            return segmentSvg(top, point, foot ? 'figure-side' : 'figure-line')
                + (foot ? '' : rightAngleSvg(point, turn, turn + 90))
                + namedPointSvg(point, 'CDE'[index], turn - 90);
        }).join('') + namedPointSvg(top, 'A', turn + 90), 'จุด A ลากไปยังเส้นตรง BF สามเส้น เส้นหนึ่งตั้งฉากกับเส้นตรง BF');
}

function pointGapQuestion() {
    let height = randomInt(4, 6);
    let feet = shuffleList([-3, -2, -1.5, 1.5, 2, 3]).slice(0, 2);

    // two feet on the same spot would put one name on top of the other
    if (Math.abs(feet[0] - feet[1]) < 1) {
        return pointGapQuestion();
    }
    feet = feet.concat(0).sort(function (a, b) { return a - b; });

    return {
        text: feet.map(function (foot, index) {
            return `A${'CDE'[index]} ยาว ${+Math.hypot(height, foot).toFixed(1)} ซม.`;
        }).join(' ') + ' จุด A อยู่ห่างจากเส้นตรง BF กี่เซนติเมตร',
        figure: pointGapFigure(height, feet, randomInt(-15, 15)),
        answer: height,
        unit: 'ซม.',
    };
}

/* ---------- a line across two others ---------- */

// The eight places an angle can be, before the whole figure is turned:
//
//        1 | 2           3, 4, 5 and 6 are inside the two lines
//     -----P-----        1, 3, 5 and 7 are on one side of the line across
//        3 | 4
//        5 | 6
//     -----Q-----
//        7 | 8
const ANGLE_PLACES = [1, 2, 3, 4, 5, 6, 7, 8];
const INSIDE_PLACES = [3, 4, 5, 6];

// what is written at places 1 to 8: across, round each point, or down each side
const ANGLE_NUMBERINGS = [
    [1, 2, 3, 4, 5, 6, 7, 8],
    [1, 2, 4, 3, 5, 6, 8, 7],
    [1, 5, 2, 6, 3, 7, 4, 8],
];

function isInside(place) {
    return INSIDE_PLACES.indexOf(place) !== -1;
}

function isSameSide(first, second) {
    return first % 2 === second % 2;
}

const PAIR_NAMES = {
    inner: 'มุมแย้งภายใน',
    outer: 'มุมแย้งภายนอก',
    side: 'มุมภายในที่อยู่บนข้างเดียวกันของเส้นตัดขวาง',
};
const PLACE_PAIRS = {
    inner: [[3, 6], [4, 5]],
    outer: [[1, 8], [2, 7]],
    side: [[3, 5], [4, 6]],
};

// มุมแย้ง have to be at different points, so 3 and 2 are not a pair
function pairKind(first, second) {
    if ((first > 4) === (second > 4) || isInside(first) !== isInside(second)) {
        return '';
    }
    if (isSameSide(first, second)) {
        return isInside(first) ? 'side' : '';
    }
    return isInside(first) ? 'inner' : 'outer';
}

// The two lines lie at `top` and `bottom` degrees and the third crosses them at `cut`.
// `marks` is { place: text }, or { place: { text, arc: true } } to draw the angle too.
function crossingFigure(options) {
    let turn = options.turn || 0, cut = options.cut + turn;
    let lines = [options.top || 0, options.bottom || 0].map(function (degrees) { return degrees + turn; });
    let points = [pointFrom(FIGURE_CENTRE, cut, 46), pointFrom(FIGURE_CENTRE, cut + 180, 46)];
    let names = options.names || [];
    let marks = options.marks || {};
    let arcs = '', texts = '';

    Object.keys(marks).forEach(function (key) {
        let place = +key, mark = marks[place], index = place > 4 ? 1 : 0, point = points[index], line = lines[index];
        let sides = [[cut, line + 180], [line, cut], [line + 180, cut + 180], [cut + 180, line + 360]][(place - 1) % 4];
        let middle = pointFrom(point, (sides[0] + sides[1]) / 2, mark.arc ? 38 : 21);

        if (mark.arc) {
            let start = pointFrom(point, sides[0], 20), end = pointFrom(point, sides[1], 20);
            arcs += `<path class="figure-arc" d="M ${point.x} ${point.y} L ${start.x} ${start.y} A 20 20 0 0 0 ${end.x} ${end.y} Z"/>`;
        }
        texts += figureName(middle, mark.arc ? mark.text : mark, 'figure-mark');
    });

    if (options.points) {
        texts += points.map(function (point, index) {
            // in the wider of the two outside angles, where there is room
            let wide = options.cut < 90;
            let away = index ? (wide ? cut + 180 + (360 - cut + lines[1] - 180) / 2 : (lines[1] + cut + 360) / 2)
                : (wide ? (cut + lines[0] + 180) / 2 : (lines[0] + cut) / 2);
            return namedPointSvg(point, options.points[index], away);
        }).join('');
    }

    return linesSvg(arcs
        + lines.map(function (degrees, index) {
            return straightLineSvg(points[index], degrees, 88, names[index], index ? -1 : 1)
                + (options.isParallel ? chevronSvg(pointFrom(points[index], degrees, 52), degrees) : '');
        }).join('')
        + `<g class="${options.isPlain ? '' : 'figure-cut'}">${straightLineSvg(FIGURE_CENTRE, cut, 100, names[2], 1)}</g>`
        + texts, options.label);
}

// far enough from flat for every angle to have room for its number
function randomCut() {
    return pickOne([randomInt(50, 80), randomInt(100, 130)]);
}

function numberedCrossing() {
    let numbers = pickOne(ANGLE_NUMBERINGS), marks = {};
    ANGLE_PLACES.forEach(function (place) { marks[place] = String(numbers[place - 1]); });

    return {
        nameOf: function (place) { return `มุม ${numbers[place - 1]}`; },
        figure: crossingFigure({
            top: randomInt(-6, 6), bottom: randomInt(-6, 6), cut: randomInt(0, 1) ? randomInt(56, 80) : randomInt(100, 124),
            turn: randomTurn(), marks: marks, label: 'เส้นตัดขวางตัดเส้นตรงสองเส้น มีมุมหมายเลข 1 ถึง 8',
        }),
    };
}

function anglePlacesQuestion(text, drawing, answer, wrong) {
    let choices = shuffleList(wrong).slice(0, 3).concat(answer).map(drawing.nameOf).sort();
    return { text: text, figure: drawing.figure, answer: drawing.nameOf(answer), choices: choices };
}

function cutQuestion() {
    let names = lineNames(3), order = shuffleList([0, 1, 2]);

    return {
        text: 'เส้นตรงใดเป็นเส้นตัดขวาง',
        figure: crossingFigure({
            cut: randomCut(), turn: randomTurn(), isPlain: true, label: 'เส้นตรงสามเส้น',
            names: order.map(function (index) { return names[index]; }),
        }),
        answer: names[order[2]].join(''),
        choices: names.map(function (name) { return name.join(''); }),
    };
}

function sameSideQuestion() {
    let drawing = numberedCrossing(), asked = pickOne(ANGLE_PLACES), wantsSame = Math.random() < 0.5;
    let fits = ANGLE_PLACES.filter(function (place) { return place !== asked && isSameSide(place, asked) === wantsSame; });
    let others = ANGLE_PLACES.filter(function (place) { return place !== asked && isSameSide(place, asked) !== wantsSame; });

    return anglePlacesQuestion(`มุมใดอยู่${wantsSame ? 'บนข้างเดียวกัน' : 'คนละข้าง'}ของเส้นตัดขวางกับ${drawing.nameOf(asked)}`,
        drawing, pickOne(fits), others);
}

function insideAngleQuestion() {
    let drawing = numberedCrossing(), wantsInside = Math.random() < 0.5;
    let fits = ANGLE_PLACES.filter(function (place) { return isInside(place) === wantsInside; });
    let others = ANGLE_PLACES.filter(function (place) { return isInside(place) !== wantsInside; });

    return anglePlacesQuestion(`มุมใดเป็นมุมภาย${wantsInside ? 'ใน' : 'นอก'}`, drawing, pickOne(fits), others);
}

/* ---------- pairs of angles ---------- */

function randomPair(kind) {
    return shuffleList(pickOne(PLACE_PAIRS[kind]));
}

function anglePairQuestion() {
    let drawing = numberedCrossing(), kind = pickOne(Object.keys(PAIR_NAMES)), pair = randomPair(kind);

    return {
        text: `${drawing.nameOf(pair[0])} กับ${drawing.nameOf(pair[1])} เป็นมุมคู่ใด`,
        figure: drawing.figure,
        answer: PAIR_NAMES[kind],
        choices: Object.values(PAIR_NAMES),
    };
}

function anglePartnerQuestion() {
    let drawing = numberedCrossing(), kind = pickOne(Object.keys(PAIR_NAMES)), pair = randomPair(kind);
    let others = ANGLE_PLACES.filter(function (place) { return pair.indexOf(place) === -1; });

    return anglePlacesQuestion(`มุมใดเป็น${PAIR_NAMES[kind]}กับ${drawing.nameOf(pair[0])}`, drawing, pair[1], others);
}

function angleClaimQuestion() {
    let drawing = numberedCrossing(), kind = pickOne(Object.keys(PAIR_NAMES)), isTrue = Math.random() < 0.5;
    let pair = randomPair(kind);

    while (!isTrue && pairKind(pair[0], pair[1]) === kind) {
        pair = shuffleList(ANGLE_PLACES).slice(0, 2);
    }

    return {
        text: `ข้อความนี้ถูกหรือผิด: ${drawing.nameOf(pair[0])} กับ${drawing.nameOf(pair[1])} เป็น${PAIR_NAMES[kind]}`,
        figure: drawing.figure,
        answer: isTrue ? 'ถูก' : 'ผิด',
        choices: ['ถูก', 'ผิด'],
    };
}

/* ---------- the sizes of the angles ---------- */

// the book writes the hat over the middle letter
function angleName(first, corner, last) {
    return `${first}${corner}\u0302${last}`;
}

function insideAngleSize(place, line, cut) {
    return place === 3 || place === 6 ? cut - line : 180 - (cut - line);
}

function angleSizeQuestion(kind) {
    let cut = randomCut(), pair = randomPair(kind), marks = {};
    let given = insideAngleSize(pair[0], 0, cut) + '°';
    let question = { answer: insideAngleSize(pair[1], 0, cut), unit: 'องศา' };
    let options = { cut: cut, turn: randomTurn(), marks: marks, isParallel: true, label: `เส้นตัดขวางตัดเส้นขนาน มุมหนึ่งมีขนาด ${given}` };

    marks[pair[0]] = { text: given, arc: true };

    if (Math.random() < 0.5) {
        marks[pair[1]] = { text: '?', arc: true };
        question.text = 'เส้นตรงสองเส้นนี้ขนานกัน มุมที่มีเครื่องหมาย ? มีขนาดกี่องศา';
    } else {
        let isTop = pair[1] < 5;
        options.names = [['A', 'B'], ['C', 'D']];
        options.points = ['E', 'F'];
        question.text = `AB // CD มุม ${angleName(options.names[isTop ? 0 : 1][pair[1] % 2 ? 0 : 1], isTop ? 'E' : 'F', isTop ? 'F' : 'E')} มีขนาดกี่องศา`;
    }

    question.figure = crossingFigure(options);
    return question;
}

const PARALLEL_REASONS = {
    inner: ['ขนานกัน เพราะมุมแย้งคู่นี้เท่ากัน', 'ไม่ขนานกัน เพราะมุมแย้งคู่นี้ไม่เท่ากัน'],
    side: ['ขนานกัน เพราะมุมภายในข้างเดียวกันคู่นี้รวมกันได้ 180°', 'ไม่ขนานกัน เพราะมุมภายในข้างเดียวกันคู่นี้รวมกันไม่ได้ 180°'],
};

function isParallelQuestion() {
    let isParallel = Math.random() < 0.5, kind = pickOne(['inner', 'side']);
    let bottom = isParallel ? 0 : pickOne([-1, 1]) * randomInt(5, 9);
    let cut = pickOne([randomInt(59, 80), randomInt(100, 121)]);
    let pair = randomPair(kind), marks = {};

    pair.forEach(function (place) {
        marks[place] = { text: insideAngleSize(place, place > 4 ? bottom : 0, cut) + '°', arc: true };
    });

    return {
        text: 'เส้นตรง AB กับเส้นตรง CD ขนานกันหรือไม่ เพราะเหตุใด',
        figure: crossingFigure({
            bottom: bottom, cut: cut, turn: randomTurn(), marks: marks, names: [['A', 'B'], ['C', 'D']],
            label: `เส้นตัดขวางตัดเส้นตรงสองเส้น มุมสองมุมมีขนาด ${marks[pair[0]].text} และ ${marks[pair[1]].text}`,
        }),
        answer: PARALLEL_REASONS[kind][isParallel ? 0 : 1],
        choices: PARALLEL_REASONS.inner.concat(PARALLEL_REASONS.side),
    };
}

/* ---------- units of volume and capacity ---------- */

// `size` is how many millilitres one of the unit holds. Every amount is kept as
// whole millilitres and divided once, so that a decimal answer comes out exact.
const VOLUME_UNITS = {
    cm3: { name: 'ลูกบาศก์เซนติเมตร', short: 'ลบ.ซม.', size: 1 },
    ml: { name: 'มิลลิลิตร', short: 'มล.', size: 1 },
    litre: { name: 'ลิตร', short: 'ลิตร', size: 1000 },
    m3: { name: 'ลูกบาศก์เมตร', short: 'ลบ.ม.', size: 1000000 },
};

function volumeText(millilitres, unit) {
    return `${commaNumber(millilitres / VOLUME_UNITS[unit].size)} ${VOLUME_UNITS[unit].name}`;
}

function volumeConvert(millilitres, from, to) {
    return {
        text: `${volumeText(millilitres, from)} เท่ากับกี่${VOLUME_UNITS[to].name}`,
        answer: millilitres / VOLUME_UNITS[to].size,
        unit: VOLUME_UNITS[to].short,
    };
}

function jugFigure(millilitres) {
    let bottom = 180, height = function (amount) { return bottom - amount * 0.15; };
    let marks = '';

    for (let amount = 100; amount <= 1000; amount += 100) {
        let isNamed = amount % 200 === 0;
        marks += `<line class="figure-tick" x1="60" y1="${height(amount)}" x2="${isNamed ? 84 : 74}" y2="${height(amount)}"/>`
            + (isNamed ? `<text class="figure-text" text-anchor="end" x="52" y="${height(amount) + 5}">${commaNumber(amount)}</text>` : '');
    }

    return `<svg viewBox="0 0 200 200" width="200" height="200" role="img" aria-label="เหยือกมีน้ำถึงขีด ${millilitres} มล.">
        <rect class="figure-water" x="60" y="${height(millilitres)}" width="100" height="${bottom - height(millilitres)}"/>
        <path class="figure-box" d="M 60 15 V ${bottom} H 160 V 15"/>${marks}
        <text class="figure-text figure-name" text-anchor="middle" x="178" y="24">มล.</text></svg>`;
}

function litreConvertQuestion() {
    let kind = randomInt(0, 3);

    if (kind === 0) {
        let level = randomInt(1, 10) * 100;
        return { text: 'น้ำในเหยือกมีปริมาตรกี่ลูกบาศก์เซนติเมตร', figure: jugFigure(level), answer: level, unit: 'ลบ.ซม.' };
    }
    if (kind === 1) {
        let units = shuffleList(['cm3', 'ml']);
        return volumeConvert(randomInt(3, 190) * 5, units[0], units[1]);
    }

    let small = pickOne(['cm3', 'ml']), amount = randomInt(2, 95) * pickOne([50, 100, 100, 1000]);
    return kind === 2 ? volumeConvert(amount, small, 'litre') : volumeConvert(amount, 'litre', small);
}

function cubicMetreQuestion() {
    if (Math.random() < 0.25) {
        let units = shuffleList(['m3', 'cm3']);
        return volumeConvert(randomInt(1, 9) * 1000000, units[0], units[1]);
    }
    let units = shuffleList(['m3', 'litre']);
    return volumeConvert(randomInt(2, 95) * pickOne([100, 100, 1000]) * 1000, units[0], units[1]);
}

function twoUnitsQuestion() {
    // a small second part is the one that gets written in the wrong place
    let whole = randomInt(1, 9), part = pickOne([randomInt(1, 19) * 5, randomInt(2, 19) * 50]);

    if (Math.random() < 0.3) {
        return Math.random() < 0.5
            ? { text: `${whole} ลูกบาศก์เมตร ${part} ลิตร เท่ากับกี่ลิตร`, answer: whole * 1000 + part, unit: 'ลิตร' }
            : { text: `${commaNumber(whole * 1000 + part)} ลิตร เท่ากับกี่ลูกบาศก์เมตร กี่ลิตร`, fields: [{ label: 'ลบ.ม.', value: whole }, { label: 'ลิตร', value: part }] };
    }

    let small = pickOne(['cm3', 'ml']);
    return Math.random() < 0.5
        ? { text: `${whole} ลิตร ${part} มิลลิลิตร เท่ากับกี่${VOLUME_UNITS[small].name}`, answer: whole * 1000 + part, unit: VOLUME_UNITS[small].short }
        : { text: `${volumeText(whole * 1000 + part, small)} เท่ากับกี่ลิตร กี่มิลลิลิตร`, fields: [{ label: 'ลิตร', value: whole }, { label: 'มล.', value: part }] };
}

function volumeCompareQuestion() {
    let units = shuffleList(pickOne([['litre', 'cm3'], ['litre', 'ml'], ['litre', 'm3'], ['cm3', 'ml']]));
    let step = units.indexOf('m3') === -1 ? 50 : 50000;
    let first = randomInt(3, 95), second = Math.random() < 0.3 ? first : first + pickOne([-1, 1]) * randomInt(1, 2);

    // ten times too much or too little is what a slipped decimal point gives
    if (second !== first && Math.random() < 0.4) {
        second = first * 10;
    }

    let amounts = shuffleList([first, second]);
    return compareQuestion(`${volumeText(amounts[0] * step, units[0])} □ ${volumeText(amounts[1] * step, units[1])} เครื่องหมายใดเติมใน □ ได้ถูกต้อง`, amounts[0], amounts[1]);
}

// A see-through box, drawn to scale: `long` across the front, `wide` going back.
// `water` is how high the water stands in it.
function boxFigure(box) {
    let scale = Math.min(180 / (box.long + 0.45 * box.wide), 145 / (box.high + 0.35 * box.wide));
    let back = { x: 0.45 * box.wide * scale, y: 0.35 * box.wide * scale };
    let long = box.long * scale, high = box.high * scale;
    let left = (300 - long - back.x) / 2, right = left + long, bottom = 185, top = bottom - high;
    let unit = box.unit || 'ซม.';
    let label = `กล่องทรงสี่เหลี่ยมมุมฉาก กว้าง ${box.wide} ยาว ${box.long} สูง ${box.high} ${unit}` + (box.water ? ` น้ำสูง ${box.water} ${unit}` : '');
    let water = '';

    if (box.water) {
        let level = bottom - box.water * scale;
        water = `<path class="figure-water" d="M ${left} ${bottom} V ${level} l ${back.x} ${-back.y} h ${long} V ${bottom - back.y} L ${right} ${bottom} Z"/>
            <path class="figure-water-top" d="M ${left} ${level} H ${right} l ${back.x} ${-back.y} h ${-long} Z"/>
            <text class="figure-text figure-name" text-anchor="middle" x="${left + long / 2}" y="${(level + bottom) / 2 + 5}">น้ำสูง ${box.water} ${unit}</text>`;
    }

    return `<svg viewBox="0 0 300 215" width="300" height="215" role="img" aria-label="${label}">${water}
        <path class="figure-box" d="M ${left} ${bottom} V ${top} H ${right} V ${bottom} Z M ${left} ${top} l ${back.x} ${-back.y} h ${long} L ${right} ${top} M ${right + back.x} ${top - back.y} v ${high} L ${right} ${bottom}"/>
        <text class="figure-text figure-name" text-anchor="middle" x="${left + long / 2}" y="${bottom + 20}">${box.long} ${unit}</text>
        <text class="figure-text figure-name" x="${right + back.x / 2 + 8}" y="${bottom - back.y / 2 + 14}">${box.wide} ${unit}</text>
        <text class="figure-text figure-name" text-anchor="end" x="${left - 8}" y="${bottom - high / 2 + 5}">${box.high} ${unit}</text></svg>`;
}

function boxCapacityQuestion() {
    if (Math.random() < 0.35) {
        let wide = randomInt(1, 3), box = { wide: wide, long: wide + randomInt(0, 3), high: pickOne([1, 1.5, 2, 2.5]), unit: 'ม.' };
        return {
            text: 'แท็งก์น้ำทรงสี่เหลี่ยมมุมฉาก วัดภายในได้ดังรูป จุน้ำได้กี่ลิตร',
            figure: boxFigure(box), answer: box.wide * box.long * box.high * 1000, unit: 'ลิตร',
        };
    }

    let inLitres = Math.random() < 0.5, step = inLitres ? 10 : 5, wide = randomInt(1, 3);
    let box = { wide: wide * step, long: (wide + randomInt(0, 3)) * step, high: randomInt(2, 4) * step };
    let volume = box.wide * box.long * box.high;

    return {
        text: `กล่องทรงสี่เหลี่ยมมุมฉาก วัดภายในได้ดังรูป จุน้ำได้กี่${inLitres ? 'ลิตร' : 'มิลลิลิตร'}`,
        figure: boxFigure(box), answer: inLitres ? volume / 1000 : volume, unit: inLitres ? 'ลิตร' : 'มล.',
    };
}

// wide enough for the words on the water to fit inside the box
function randomTank() {
    let wide = randomInt(1, 4) * 10;
    return { wide: wide, long: Math.max(30, wide + randomInt(0, 2) * 10), high: randomInt(3, 4) * 10, water: randomInt(2, 5) * 5 };
}

const VOLUME_WORD_QUESTIONS = [
    function () {
        let tank = randomTank();
        return { text: 'ตู้ปลาใบนี้มีน้ำอยู่กี่ลิตร', figure: boxFigure(tank), answer: tank.wide * tank.long * tank.water / 1000, unit: 'ลิตร' };
    },
    function () {
        let tank = randomTank();
        return { text: 'ต้องเติมน้ำอีกกี่ลิตร น้ำจึงจะเต็มตู้ปลาใบนี้', figure: boxFigure(tank), answer: tank.wide * tank.long * (tank.high - tank.water) / 1000, unit: 'ลิตร' };
    },
    function () {
        let tank = randomTank();
        return {
            text: `ถังทรงสี่เหลี่ยมมุมฉาก ก้นถังกว้าง ${tank.wide} ซม. ยาว ${tank.long} ซม. เทน้ำลงไป ${commaNumber(tank.wide * tank.long * tank.water / 1000)} ลิตร น้ำสูงกี่เซนติเมตร`,
            answer: tank.water, unit: 'ซม.',
        };
    },
    function () {
        let glass = pickOne([200, 250, 300, 500]), total = glass * randomInt(4, 24);
        return { text: `มีน้ำส้ม ${commaNumber(total / 1000)} ลิตร แบ่งใส่ขวด ขวดละ ${glass} ลูกบาศก์เซนติเมตร ได้กี่ขวดพอดี`, answer: total / glass, unit: 'ขวด' };
    },
    function () {
        let rate = pickOne([50, 100, 200, 250]), minutes = randomInt(2, 12) * 10;
        return { text: `บ่อน้ำจุ ${commaNumber(rate * minutes / 1000)} ลูกบาศก์เมตร เปิดน้ำใส่นาทีละ ${rate} ลิตร กี่นาทีจึงจะเต็มบ่อ`, answer: minutes, unit: 'นาที' };
    },
    function () {
        let glass = pickOne([150, 200, 250]), days = randomInt(3, 6), start = (Math.floor(glass * days / 500) + randomInt(1, 3)) * 500;
        return { text: `มีนม ${commaNumber(start / 1000)} ลิตร ${pickOne(wordNames)}ดื่มวันละ ${glass} มิลลิลิตร ครบ ${days} วัน เหลือนมกี่มิลลิลิตร`, answer: start - glass * days, unit: 'มล.' };
    },
];

/* ---------- reading and writing percentages ---------- */

// every one of these goes into 100 a whole number of times
const PERCENT_BOTTOMS = [2, 4, 5, 10, 20, 25, 50];

// 5% and 50% are the pair most often mixed up, so both kinds come up a lot
function randomPercent() {
    return pickOne([randomInt(1, 9), randomInt(1, 9) * 10, randomInt(11, 99), randomInt(11, 99)]);
}

function percentDecimal(percent) {
    return +(percent / 100).toFixed(4);
}

function percentFraction(percent) {
    let divisor = gcfOf(percent, 100);
    return `${percent / divisor}/${100 / divisor}`;
}

function hundredGridFigure(percent, isAcross) {
    let cells = Array.from({ length: 100 }, function (unused, index) {
        let tens = Math.floor(index / 10) * 18 + 1, ones = index % 10 * 18 + 1;
        return `<rect class="figure-cell${index < percent ? ' is-on' : ''}" x="${isAcross ? ones : tens}" y="${isAcross ? tens : ones}" width="18" height="18"/>`;
    }).join('');

    return `<svg viewBox="0 0 182 182" width="182" height="182" role="img" aria-label="ตาราง 100 ช่อง">${cells}</svg>`;
}

function percentGridQuestion() {
    let percent = randomPercent(), figure = hundredGridFigure(percent, Math.random() < 0.5);

    return pickOne([
        { text: 'ตารางมี 100 ช่อง ส่วนที่ระบายสีคิดเป็นร้อยละเท่าใด', figure: figure, answer: percent },
        { text: 'ตารางมี 100 ช่อง ส่วนที่ระบายสีคิดเป็นกี่เปอร์เซ็นต์', figure: figure, answer: percent, unit: '%' },
        { text: 'ตารางมี 100 ช่อง ส่วนที่ไม่ได้ระบายสีคิดเป็นร้อยละเท่าใด', figure: figure, answer: 100 - percent },
    ]);
}

const PERCENT_MEANINGS = [
    { who: 'นักเรียน', does: 'ชอบเล่นกีฬา', unit: 'คน' },
    { who: 'นักเรียน', does: 'มาโรงเรียนด้วยรถประจำทาง', unit: 'คน' },
    { who: 'ไข่ในแผง', does: 'เป็นไข่เป็ด', unit: 'ฟอง' },
    { who: 'หนังสือในห้องสมุด', does: 'เป็นนิทาน', unit: 'เล่ม' },
];

function percentWriteQuestion() {
    let percent = randomPercent(), item = pickOne(PERCENT_MEANINGS);

    return pickOne([
        function () {
            return choiceQuestion(`ร้อยละ ${percent} เขียนโดยใช้สัญลักษณ์ % ได้อย่างไร`, percent + '%', [percentDecimal(percent) + '%', percent + '/100%', percent * 100 + '%']);
        },
        function () {
            return choiceQuestion(`${percent}% หมายถึงข้อใด`, `${percent} ส่วน ใน 100 ส่วน`,
                [`${percent} ส่วน ใน 10 ส่วน`, `100 ส่วน ใน ${percent} ส่วน`, `${percent} ส่วน ใน 1,000 ส่วน`]);
        },
        function () {
            return { text: `${item.who}ร้อยละ ${percent} ${item.does} ถ้ามีทั้งหมด 100 ${item.unit} จะมีที่${item.does}กี่${item.unit}`, answer: percent, unit: item.unit };
        },
        function () {
            return { text: `${item.who} ${percent}% ${item.does} ส่วนที่เหลือที่ไม่ได้${item.does}คิดเป็นกี่เปอร์เซ็นต์`, answer: 100 - percent, unit: '%' };
        },
    ])();
}

function percentFractionQuestion() {
    if (Math.random() < 0.4) {
        let percent = randomPercent();
        return Object.assign({ text: `${pickOne([`ร้อยละ ${percent}`, `${percent}%`])} เขียนเป็นเศษส่วนได้อย่างไร` }, fractionFields(percent, 100));
    }

    let bottom = pickOne(PERCENT_BOTTOMS.concat(100)), top = randomInt(1, bottom - 1);
    return { text: `${top}/${bottom} เขียนเป็นร้อยละได้เท่าใด`, answer: top * 100 / bottom };
}

function percentDecimalQuestion() {
    let percent = randomPercent();

    return Math.random() < 0.5
        ? { text: `${pickOne([`ร้อยละ ${percent}`, `${percent}%`])} เขียนเป็นทศนิยมได้อย่างไร`, answer: percentDecimal(percent) }
        : { text: `${percentDecimal(percent)} คิดเป็นกี่เปอร์เซ็นต์`, answer: percent, unit: '%' };
}

const PERCENT_FORMS = [
    function (percent) { return percent + '%'; },
    percentDecimal,
    percentFraction,
];

function percentMatchQuestion() {
    let percent = randomPercent(), forms = shuffleList(PERCENT_FORMS);
    // the point in the wrong place, the part left over, and the digits swapped round
    let slips = [percent * 10, percent / 10, 100 - percent, percent % 10 * 10 + Math.floor(percent / 10), percent + 10]
        .filter(function (value, index, all) { return value && value !== percent && all.indexOf(value) === index; });
    let wrong = shuffleList(slips).slice(0, 3).map(function (value) {
        return String((value % 1 ? pickOne(PERCENT_FORMS.slice(0, 2)) : pickOne(PERCENT_FORMS))(value));
    });

    return choiceQuestion(`ข้อใดเท่ากับ ${forms[0](percent)}`, String(forms[1](percent)), wrong);
}

function percentCompareQuestion() {
    let first = randomPercent(), forms = shuffleList(PERCENT_FORMS);
    let second = pickOne([first, first < 10 ? first * 10 : Math.floor(first / 10), randomPercent(), randomPercent()]);
    let pair = shuffleList([first, second]);

    return compareQuestion(`${forms[0](pair[0])} □ ${forms[1](pair[1])} เครื่องหมายใดเติมใน □ ได้ถูกต้อง`, pair[0], pair[1]);
}

const PERCENT_PARTS = [
    function (part, total) { return `สอบได้ ${part} คะแนน จากคะแนนเต็ม ${total} คะแนน คิดเป็นร้อยละเท่าใด`; },
    function (part, total) { return `มีลูกโป่ง ${total} ลูก เป็นสีแดง ${part} ลูก ลูกโป่งสีแดงคิดเป็นร้อยละเท่าใดของลูกโป่งทั้งหมด`; },
    function (part, total) { return `ห้องหนึ่งมีนักเรียน ${total} คน ใส่แว่น ${part} คน คนที่ใส่แว่นคิดเป็นร้อยละเท่าใดของทั้งห้อง`; },
];

function percentPartQuestion() {
    // 40 is not a factor of 100, but parts of it still come to a whole percentage
    let total = pickOne([10, 20, 25, 50, 40, 200]), step = total > 25 ? total / gcfOf(total, 100) : 1;
    let part = randomInt(1, total / step - 1) * step;

    return { text: pickOne(PERCENT_PARTS)(part, total), answer: part * 100 / total };
}

/* ---------- the lessons ---------- */

function learnCrossing(marks, isParallel, label) {
    let drawn = {};
    Object.keys(marks).forEach(function (place) { drawn[place] = { text: marks[place], arc: true }; });
    return crossingFigure({ cut: 65, marks: drawn, isParallel: isParallel, label: label });
}

function learnNumbers(places) {
    let marks = {};
    places.forEach(function (place) { marks[place] = String(place); });
    return crossingFigure({ cut: 65, marks: marks, label: 'เส้นตัดขวางตัดเส้นตรงสองเส้น มีมุม ' + places.join(' ') });
}

addLessons('p5', [
    // บัญญัติไตรยางศ์ then ร้อยละ, which open the second ป.5 book
    { moved: 'menu_p5_proportion' },
    {
        id: 'p5percent', menu: 'อ่านและเขียนร้อยละ', title: 'อ่านและเขียนร้อยละ (ป.5)', label: 'อ่านและเขียนร้อยละ (ป.5)',
        intro: 'รู้ความหมายของร้อยละ และเขียนเป็นเศษส่วนกับทศนิยม', icon: 'bi-grid-3x3-gap-fill', op: 'percentage',
        modes: [
            { label: 'ตารางร้อยช่อง', build: percentGridQuestion },
            { label: 'ความหมาย', build: percentWriteQuestion },
            { label: 'เศษส่วน', build: percentFractionQuestion },
            { label: 'ทศนิยม', build: percentDecimalQuestion },
            { label: 'เทียบกัน', build: function () { return pickOne([percentMatchQuestion, percentCompareQuestion])(); } },
            { label: 'คิดเป็นร้อยละ', build: percentPartQuestion },
        ],
        learn: [{
            label: 'ความหมาย',
            title: 'ร้อยละ คือ กี่ส่วนใน 100 ส่วน',
            steps: [
                { say: 'แบ่งรูปเป็น 100 ช่องเท่า ๆ กัน ระบายสี 25 ช่อง เรียกว่า <strong>ร้อยละ 25</strong>', show: hundredGridFigure(25, false) },
                { say: 'ร้อยละ กับ เปอร์เซ็นต์ คือคำเดียวกัน ใช้สัญลักษณ์ %', show: learnLines(['ร้อยละ 25 = <strong>25%</strong>']) },
                { say: 'ทั้งหมดคือร้อยละ 100 ส่วนที่ไม่ได้ระบายสีจึงเป็น 100 − 25', show: learnLines(['100 − 25 = <strong>ร้อยละ 75</strong>']) },
            ],
        }, {
            label: 'เศษส่วน',
            title: 'ร้อยละ กับ เศษส่วน',
            steps: [
                { say: 'ร้อยละเขียนเป็นเศษส่วนที่มี<strong>ตัวส่วนเป็น 100</strong>', show: learnLines([`25% = ${learnFraction(25, 100)} = ${learnFraction(1, 4)}`]) },
                { say: 'ถ้าตัวส่วนยังไม่เป็น 100 ให้คูณทั้งเศษและส่วน<strong>ให้ตัวส่วนเป็น 100</strong> ก่อน', show: learnLines([`${learnFraction(3, 5)} = ${learnFraction('3 × 20', '5 × 20')} = ${learnFraction(60, 100)}`]) },
                { say: 'แล้วอ่านตัวเศษเป็นร้อยละได้เลย', show: learnLines([`${learnFraction(60, 100)} = <strong>ร้อยละ 60</strong>`]) },
            ],
        }, {
            label: 'ทศนิยม',
            title: 'ร้อยละ กับ ทศนิยม',
            steps: [
                { say: 'ร้อยละเป็นทศนิยม ให้หารด้วย 100', show: learnLines([`25% = ${learnFraction(25, 100)} = <strong>0.25</strong>`]) },
                { say: 'ระวัง 5% กับ 50% ไม่เท่ากัน 5% มีแค่ 5 ใน 100 จึงต้องมี 0 หน้าเลข 5', show: learnLines(['5% = <strong>0.05</strong>', '50% = <strong>0.50 = 0.5</strong>']) },
                { say: 'ทศนิยมเป็นร้อยละ ให้คูณด้วย 100', show: learnLines(['0.4 × 100 = 40', '0.4 = <strong>40%</strong>']) },
            ],
        }, {
            label: 'เทียบกัน',
            title: '0.3 กับ 1/4 อันไหนมากกว่า',
            steps: [
                { say: 'รูปแบบไม่เหมือนกัน เปลี่ยนเป็นร้อยละให้หมดก่อน', show: learnLines(['0.3 = 30%', `${learnFraction(1, 4)} = ${learnFraction(25, 100)} = 25%`]) },
                { say: 'แล้วจึงเทียบกัน', show: learnLines(['30% &gt; 25%', `<strong>0.3 มากกว่า ${learnFraction(1, 4)}</strong>`]) },
            ],
        }, {
            label: 'คิดเป็นร้อยละ',
            title: 'สอบได้ 18 คะแนน จากคะแนนเต็ม 20 คะแนน',
            steps: [
                { say: 'เขียนเป็นเศษส่วน ส่วนที่ได้อยู่บน ทั้งหมดอยู่ล่าง', show: learnLines([learnFraction(18, 20)]) },
                { say: 'ทำตัวส่วนให้เป็น 100', show: learnLines([`${learnFraction('18 × 5', '20 × 5')} = ${learnFraction(90, 100)}`]) },
                { say: 'ตอบเป็นร้อยละ', show: learnLines(['<strong>ตอบ ร้อยละ 90</strong>']) },
            ],
        }],
    },
    { moved: 'menu_p5_percentage' },
    {
        id: 'p5parallel', menu: 'เส้นขนานและมุม', title: 'เส้นขนานและมุม (ป.5)', label: 'เส้นขนานและมุม (ป.5)',
        intro: 'รู้จักเส้นขนาน เส้นตั้งฉาก มุมแย้ง และหาขนาดของมุม', icon: 'bi-hash', op: 'angle',
        modes: [
            { label: 'ขนาน / ตั้งฉาก', build: function () { return pickOne([linesQuestion, linesQuestion, parallelPairQuestion, hexagonQuestion, rightAngleQuestion])(); } },
            { label: 'ระยะห่าง', build: function () { return pickOne([lineGapQuestion, pointGapQuestion])(); } },
            { label: 'เส้นตัดขวาง', build: function () { return pickOne([cutQuestion, sameSideQuestion, insideAngleQuestion])(); } },
            { label: 'ชื่อคู่มุม', build: function () { return pickOne([anglePairQuestion, anglePartnerQuestion, angleClaimQuestion])(); } },
            { label: 'มุมแย้ง', build: function () { return angleSizeQuestion('inner'); } },
            { label: 'รวมได้ 180°', build: function () { return angleSizeQuestion('side'); } },
            { label: 'ขนานกันไหม', build: isParallelQuestion },
        ],
        learn: [{
            label: 'ขนาน / ตั้งฉาก',
            title: 'ดูเส้นตรงสองเส้น',
            steps: [
                { say: '<strong>เส้นตั้งฉาก</strong> ตัดกันเป็นมุมฉาก 90 องศา เขียนว่า AB ⊥ CD', show: twoLinesFigure(0, 90, false, [['A', 'B'], ['C', 'D']]) },
                { say: '<strong>เส้นขนาน</strong> อยู่ห่างกันเท่ากันตลอด ต่อให้ยาวแค่ไหนก็ไม่ตัดกัน เขียนว่า AB // CD', show: twoLinesFigure(0, 0, true, [['A', 'B'], ['C', 'D']]) },
                { say: 'สองเส้นนี้ยังไม่ตัดกัน แต่ด้านหนึ่งชิดกว่าอีกด้าน ถ้าลากต่อจะตัดกัน จึง<strong>ไม่ขนาน</strong>', show: twoLinesFigure(0, 16, true, [['A', 'B'], ['C', 'D']]) },
            ],
        }, {
            label: 'ระยะห่าง',
            title: 'วัดระยะห่างให้ถูก',
            steps: [
                { say: 'ระยะห่างจากจุดไปเส้นตรง ต้องวัดตามเส้นที่<strong>ตั้งฉาก</strong> ซึ่งสั้นที่สุด ในรูปคือ AD', show: pointGapFigure(5, [-2, 0, 3], 0) },
                { say: 'จะรู้ว่าสองเส้นขนานกันไหม ให้วัดระยะห่าง<strong>อย่างน้อย 2 ที่</strong> ถ้าเท่ากันคือขนาน', show: gapFigure([2, 2], 0) },
                { say: 'ถ้าไม่เท่ากัน สองเส้นนี้ไม่ขนานกัน', show: gapFigure([2.3, 1.7], 0) },
            ],
        }, {
            label: 'เส้นตัดขวาง',
            title: 'เส้นที่ตัดเส้นตรงสองเส้น',
            steps: [
                { say: 'เส้นที่ตัดเส้นตรงตั้งแต่ 2 เส้นขึ้นไปเรียกว่า<strong>เส้นตัดขวาง</strong> ทำให้เกิดมุม 8 มุม', show: learnNumbers(ANGLE_PLACES) },
                { say: 'มุม 1, 3, 5, 7 อยู่<strong>ข้างเดียวกัน</strong>ของเส้นตัดขวาง ส่วน 2, 4, 6, 8 อยู่อีกข้าง', show: learnNumbers([1, 3, 5, 7]) },
                { say: 'มุม 3, 4, 5, 6 อยู่ระหว่างเส้นตรงสองเส้น เรียกว่า<strong>มุมภายใน</strong> ที่เหลือเป็น<strong>มุมภายนอก</strong>', show: learnNumbers(INSIDE_PLACES) },
            ],
        }, {
            label: 'ชื่อคู่มุม',
            title: 'ดู 3 อย่าง: ใน/นอก ข้างไหน จุดไหน',
            steps: [
                { say: '<strong>มุมแย้งภายใน</strong> คือมุมภายในที่อยู่คนละข้างของเส้นตัดขวาง และอยู่คนละจุดตัด', show: learnCrossing({ 4: '4', 5: '5' }, false, 'มุมแย้งภายใน 4 กับ 5') },
                { say: '<strong>มุมแย้งภายนอก</strong> คล้ายกัน แต่เป็นมุมภายนอกทั้งคู่', show: learnCrossing({ 1: '1', 8: '8' }, false, 'มุมแย้งภายนอก 1 กับ 8') },
                { say: '<strong>มุมภายในที่อยู่บนข้างเดียวกัน</strong> คือมุมภายในทั้งคู่ อยู่ข้างเดียวกัน แต่คนละจุดตัด', show: learnCrossing({ 4: '4', 6: '6' }, false, 'มุมภายในข้างเดียวกัน 4 กับ 6') },
                { say: 'ระวัง มุม 2 กับมุม 3 อยู่ที่<strong>จุดตัดเดียวกัน</strong> จึงไม่ใช่มุมแย้ง', show: learnCrossing({ 2: '2', 3: '3' }, false, 'มุม 2 กับ 3 อยู่ที่จุดเดียวกัน') },
            ],
        }, {
            label: 'มุมแย้ง',
            title: 'เส้นขนานกัน มุมแย้งเท่ากัน',
            steps: [
                { say: 'ลูกศรกลางเส้นบอกว่าสองเส้นนี้ขนานกัน ถ้าพูดว่า "มุมแย้ง" เฉย ๆ จะหมายถึงมุมแย้งภายใน', show: learnCrossing({ 3: '65°', 6: '?' }, true, 'เส้นขนาน มุมแย้ง 65 องศา กับมุมที่ถาม') },
                { say: '<strong>มุมแย้งมีขนาดเท่ากัน</strong> มุมที่ถามจึงเท่ากับมุมที่รู้', show: learnLines(['<strong>ตอบ 65 องศา</strong>']) },
                { say: 'ถ้าโจทย์เรียกมุมด้วยตัวอักษร 3 ตัว ตัวกลางคือจุดยอดของมุม', show: learnLines([`${angleName('A', 'E', 'F')} มีจุดยอดอยู่ที่ E`]) },
            ],
        }, {
            label: 'รวมได้ 180°',
            title: 'มุมภายในข้างเดียวกัน',
            steps: [
                { say: 'เมื่อเส้นตรงขนานกัน <strong>มุมภายในที่อยู่บนข้างเดียวกันรวมกันได้ 180 องศา</strong>', show: learnCrossing({ 4: '115°', 6: '?' }, true, 'เส้นขนาน มุมภายในข้างเดียวกัน 115 องศา กับมุมที่ถาม') },
                { say: 'เอา 180 ตั้ง ลบด้วยมุมที่รู้', show: learnLines(['180 − 115 = 65', '<strong>ตอบ 65 องศา</strong>']) },
            ],
        }, {
            label: 'ขนานกันไหม',
            title: 'ใช้มุมตรวจว่าขนานกันหรือไม่',
            steps: [
                { say: 'ดูก่อนว่ามุมสองมุมเป็นคู่แบบไหน ถ้าเป็นมุมแย้ง ให้ดูว่า<strong>เท่ากันไหม</strong>', show: learnLines(['70° กับ 70° → ขนานกัน', '70° กับ 76° → ไม่ขนานกัน']) },
                { say: 'ถ้าเป็นมุมภายในข้างเดียวกัน ให้ดูว่า<strong>รวมกันได้ 180 ไหม</strong>', show: learnLines(['70 + 110 = 180 → ขนานกัน', '70 + 104 = 174 → ไม่ขนานกัน']) },
            ],
        }, {
            label: 'สร้างเส้นขนาน',
            title: 'ลองวาดในสมุด ให้ห่างกัน 2 ซม.',
            steps: [
                { say: 'วางไม้ฉากบนเส้นตรง CD วัดขึ้นไป 2 ซม. แล้วจุดไว้', show: gapFigure([2, 2], 0, { count: 1 }) },
                { say: 'เลื่อนไม้ฉากไปอีกที่ วัดขึ้นไป 2 ซม. เท่าเดิม แล้วจุดไว้', show: gapFigure([2, 2], 0, { count: 2 }) },
                { say: 'ลากเส้นตรงผ่านจุดทั้งสอง จะได้ AB // CD', show: gapFigure([2, 2], 0) },
            ],
        }],
    },
    // shapes come after lines and angles in the ป.5 book
    { moved: 'menu_p5_quadrilateral' },
    { moved: 'menu_p5_quadarea' },
    { moved: 'menu_p5_prism' },
    { moved: 'menu_p5_volume' },
    {
        id: 'p5capacity', menu: 'หน่วยปริมาตรและความจุ', title: 'หน่วยปริมาตรและความจุ (ป.5)', label: 'หน่วยปริมาตรและความจุ (ป.5)',
        intro: 'เปลี่ยนหน่วยระหว่าง ลบ.ซม. มล. ลิตร และ ลบ.ม.', icon: 'bi-droplet-half', op: 'capacity',
        modes: [
            { label: 'ลบ.ซม. กับลิตร', build: litreConvertQuestion },
            { label: 'ลบ.ม. กับลิตร', build: cubicMetreQuestion },
            { label: 'สองหน่วย', build: twoUnitsQuestion },
            { label: 'เปรียบเทียบ', build: volumeCompareQuestion },
            { label: 'กล่องจุเท่าไร', build: boxCapacityQuestion },
            { label: 'โจทย์ปัญหา', build: function () { return pickOne(VOLUME_WORD_QUESTIONS)(); } },
        ],
        learn: [{
            label: 'ลบ.ซม. กับลิตร',
            title: '1 ลูกบาศก์เซนติเมตร จุน้ำ 1 มิลลิลิตร',
            steps: [
                { say: 'กล่องเล็กที่กว้าง ยาว สูง ด้านละ 1 ซม. จุน้ำได้ <strong>1 มิลลิลิตร</strong> พอดี สองหน่วยนี้จึงใช้ตัวเลขเดียวกัน', show: learnLines(['<strong>1 ลบ.ซม. = 1 มล.</strong>', '350 ลบ.ซม. = 350 มล.']) },
                { say: 'กล่องที่กว้าง ยาว สูง ด้านละ 10 ซม. จุน้ำได้ 10 × 10 × 10 = 1,000 ลบ.ซม. เท่ากับ <strong>1 ลิตร</strong>', show: boxFigure({ long: 10, wide: 10, high: 10 }) },
                { say: 'เปลี่ยนเป็นลิตรให้<strong>หารด้วย 1,000</strong> เปลี่ยนจากลิตรให้<strong>คูณด้วย 1,000</strong>', show: learnLines(['2,500 ลบ.ซม. → 2,500 ÷ 1,000 = <strong>2.5 ลิตร</strong>', '1.2 ลิตร → 1.2 × 1,000 = <strong>1,200 มล.</strong>']) },
            ],
        }, {
            label: 'ลบ.ม. กับลิตร',
            title: '1 ลูกบาศก์เมตร จุน้ำ 1,000 ลิตร',
            steps: [
                { say: 'ถังที่กว้าง ยาว สูง ด้านละ 1 เมตร คือ 1 ลูกบาศก์เมตร', show: boxFigure({ long: 1, wide: 1, high: 1, unit: 'ม.' }) },
                { say: '1 เมตรคือ 100 ซม. จึงคูณกันได้ 1,000,000 ลบ.ซม. หารด้วย 1,000 เป็น <strong>1,000 ลิตร</strong>', show: learnLines(['100 × 100 × 100 = 1,000,000 ลบ.ซม.', '<strong>1 ลบ.ม. = 1,000 ลิตร</strong>']) },
                { say: 'เปลี่ยนเป็นลิตรให้คูณด้วย 1,000 เปลี่ยนเป็น ลบ.ม. ให้หารด้วย 1,000', show: learnLines(['3.5 ลบ.ม. = <strong>3,500 ลิตร</strong>', '800 ลิตร = <strong>0.8 ลบ.ม.</strong>']) },
            ],
        }, {
            label: 'สองหน่วย',
            title: '2,050 ลบ.ซม. เท่ากับกี่ลิตร กี่มิลลิลิตร',
            steps: [
                { say: 'แยกเป็นพันก่อน ทุก 1,000 ลบ.ซม. คือ 1 ลิตร', show: learnLines(['2,050 = 2,000 + 50']) },
                { say: 'ส่วนที่เหลือไม่ถึงพัน คือมิลลิลิตร', show: learnLines(['<strong>ตอบ 2 ลิตร 50 มิลลิลิตร</strong>']) },
                { say: 'ระวังตอนรวมกลับ 2 ลิตร 50 มิลลิลิตร ไม่ใช่ 250 และไม่ใช่ 2,500', show: learnLines(['2 × 1,000 + 50 = <strong>2,050</strong>']) },
            ],
        }, {
            label: 'เปรียบเทียบ',
            title: '1.5 ลิตร กับ 1,050 ลบ.ซม.',
            steps: [
                { say: 'หน่วยไม่เหมือนกัน ยังเทียบตัวเลขไม่ได้ เปลี่ยนให้เป็น<strong>หน่วยเดียวกัน</strong>ก่อน', show: learnLines(['1.5 ลิตร = 1,500 ลบ.ซม.']) },
                { say: 'แล้วจึงเทียบตัวเลข', show: learnLines(['1,500 &gt; 1,050', '<strong>1.5 ลิตร &gt; 1,050 ลบ.ซม.</strong>']) },
            ],
        }, {
            label: 'กล่องจุเท่าไร',
            title: 'หาความจุของกล่อง',
            steps: [
                { say: 'ความจุคือปริมาตรข้างใน หาด้วย กว้าง × ยาว × สูง', show: boxFigure({ long: 30, wide: 20, high: 20 }) },
                { say: 'วัดเป็นเซนติเมตร จะได้ ลบ.ซม. แล้วหารด้วย 1,000 เป็นลิตร', show: learnLines(['20 × 30 × 20 = 12,000 ลบ.ซม.', '12,000 ÷ 1,000 = <strong>12 ลิตร</strong>']) },
                { say: 'ถ้าวัดเป็นเมตร จะได้ ลบ.ม. ให้คูณด้วย 1,000 เป็นลิตร', show: learnLines(['1 × 2 × 1.5 = 3 ลบ.ม.', '3 × 1,000 = <strong>3,000 ลิตร</strong>']) },
            ],
        }, {
            label: 'โจทย์ปัญหา',
            title: 'ต้องเติมน้ำอีกกี่ลิตรจึงจะเต็ม',
            steps: [
                { say: 'ตู้ปลาสูง 30 ซม. มีน้ำสูง 20 ซม. ส่วนที่ยังว่างจึงสูง 30 − 20 = 10 ซม.', show: boxFigure({ long: 40, wide: 20, high: 30, water: 20 }) },
                { say: 'หาปริมาตรของส่วนที่ว่าง', show: learnLines(['20 × 40 × 10 = 8,000 ลบ.ซม.']) },
                { say: 'เปลี่ยนเป็นหน่วยที่โจทย์ถาม', show: learnLines(['8,000 ÷ 1,000 = 8', '<strong>ตอบ 8 ลิตร</strong>']) },
            ],
        }],
    },
    { moved: 'menu_p5_linegraph' },
    { moved: 'menu_p5_barwrite' },
    { moved: 'menu_p5_wordproblem' },
]);
