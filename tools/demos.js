'use strict';

// The demos on the cards, as markup, and what they show. Each has all its states
// on top of each other. data-on lists the steps in which a part can be seen, and
// `hold` how long each step stays, in tenths of a second. `still` is the step
// that the page starts with, and stays at without motion or JavaScript.
//
// Everything here is true: tests/unit/demos.test.js works it all out again.

const CONTENT = {
  photo: ['lake.jpg → lake.webp', 'Compress: before | after', 'Crop 16:9', 'Location: found', 'Location: removed ✓'],
  codes: [[200, 'OK'], [301, 'Moved Permanently'], [401, 'Unauthorized'], [404, 'Not Found'], [429, 'Too Many Requests'], [503, 'Service Unavailable']],
  // First a sign as in a patch: removed, added, or the same in both.
  diff: ['  const limit = 10;', '- return items;', '+ return items.slice(0, limit);', '  }'],
  regex: { source: '\\d{4}-\\d{2}-\\d{2}', flags: 'g', lines: ['due 2026-12-31, then', 'due 2027-01-15'], matches: ['2026-12-31', '2027-01-15'] },
  json: '{"id":42,"name":"Ada","ok":true}',
  // Signed with the secret in the test. It opens nothing.
  token: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiI0MiJ9.6crJ5pQiJ_m0fbw0Zofqwyh-SZnOC0oOU_MfRcpqCdY',
  tokenSays: ['{ "alg": "HS256" }', '{ "sub": "42" }', 'signature: valid ✓'],
  // With 6 digits, as Unit Converter starts.
  units: [['5 km', '3.10686 mi'], ['72 °F', '22.2222 °C'], ['1 kg', '2.20462 lb'], ['100 km/h', '62.1371 mph']],
  // With the symbols that Password Generator starts with, and its words for the strength.
  passwords: [['w7#Kp2!m', 'Fair'], ['Vx4$nB8&hL6s', 'Good'], ['r9@Tc5%YZm3q*Hd8=Wk2', 'Excellent']],
  icons: ['x', '{}', 'A', '#'],
  qrAddress: 'https://xitas.github.io/quick-qr/',
};

// Version 3 with error correction M.
const QR = [
  '#######.#.##.###..#...#######',
  '#.....#.#....###.#.#..#.....#',
  '#.###.#.#...###....#..#.###.#',
  '#.###.#.....#.##.####.#.###.#',
  '#.###.#.##...#.#..##..#.###.#',
  '#.....#..#.####.......#.....#',
  '#######.#.#.#.#.#.#.#.#######',
  '..........##..#..............',
  '#..######.#.######...#..#.###',
  '#.#.#...###.#.#....###.##.##.',
  '...####...##..#..##.##..#.#..',
  '##.#....#.....##.#.#.#.###..#',
  '.#..#.#..#.#.##.#..#####....#',
  '.#...#..#..#..........#######',
  '##..####.####.##...##...#.#.#',
  '######.#...#.###.......##.#.#',
  '..#...#.#.#..............#...',
  '######..#..##..##.###...#.##.',
  '###.###.#.#..########.#.##..#',
  '##..##...#.###.#...####..##..',
  '##.#..###.#..#.#.#..########.',
  '........#....#.#..#.#...##...',
  '#######.######.##.###.#.##...',
  '#.....#.###..#..##.##...#..##',
  '#.###.#.#.#.##.#...#######.##',
  '#.###.#.####..########......#',
  '#.###.#..#..#.##.##..#.##.###',
  '#.....#..#..##.....#....###.#',
  '#######.#...#.#...###..#.#...',
];

const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const on = (...steps) => ` data-on="${steps.join(' ')}"`;
const stack = (parts) => `<div class="stack">${parts.join('')}</div>`;

// Draws the dark squares as lines, one for each run in a row.
function qrPath(isPart) {
  let d = '';
  QR.forEach((row, y) => {
    for (const { 0: run, index: x } of row.matchAll(/#+/g)) if (isPart(x, y)) d += `M${x} ${y}.5h${run.length}`;
  });
  return d;
}
const isCorner = (x, y) => (x < 8 && (y < 7 || y > 21)) || (x > 20 && y < 7);

function regexText(marked) {
  let n = -1;
  const mark = (line) => escape(line).replace(new RegExp(CONTENT.regex.source, 'g'), (match) => (marked.includes(++n) ? `<b class="hit">${match}</b>` : match));
  return CONTENT.regex.lines.map((line) => `<div>${mark(line)}</div>`).join('');
}

const tokenText = (marked) => CONTENT.token.split('.').map((part, i) => (i === marked ? `<b class="hit">${part}</b>` : part)).join('.');

const DEMOS = {
  pixelstudio: {
    still: 3,
    hold: [26, 26, 26, 26, 18, 36, 22, 30],
    lit: [[0, 1], [2, 3], [4, 5], [6, 7]], // The steps of each button below the demo.
    html: () => `<div class="photo">
<svg class="scene" viewBox="0 0 700 230" preserveAspectRatio="xMidYMid slice"><defs><g id="scene"><path class="sky" d="M0 0h700v230H0z"/><circle class="sun" cx="455" cy="66" r="24"/><path class="far" d="M0 140L130 52l120 72 110-50 180 74 160-56v98H0z"/><path class="near" d="M0 176l190-38 200 34 150-24 160 30v52H0z"/></g></defs><use href="#scene"/></svg>
<div class="after"${on(2, 3)}><svg class="scene" viewBox="0 0 700 230" preserveAspectRatio="xMidYMid slice"><use href="#scene"/></svg></div>
<div class="divider"${on(0, 1, 2, 3)}></div>
<div class="crop"${on(4, 5)}><i class="shade above"></i><i class="shade below"></i><i class="shade before"></i><i class="shade behind"></i><i class="edge top"></i><i class="edge bottom"></i><i class="edge left"></i><i class="edge right"></i></div>
<div class="photo-label">${CONTENT.photo.map((text, i) => `<span${on(...[[0, 1], [2, 3], [4, 5], [6], [7]][i])}>${escape(text)}</span>`).join('')}</div>
</div>`,
  },
  svgstudio: {
    still: 0,
    hold: [32, 32, 32, 32],
    html: () => `<svg class="curve" viewBox="0 0 340 130"><g transform="translate(50 90) rotate(-11.768)"><g class="bend"><path class="arm" d="M0 0L100-60 245.153 0"/><path class="stroke" d="M0 0Q100-60 245.153 0"/><path class="handle" d="M100-60h.01"/></g></g><path class="end" d="M45 85h10v10H45zM285 35h10v10h-10z"/></svg>`,
  },
  'favicon-maker': {
    still: 0,
    hold: [30, 30, 30, 30],
    html: () => stack(CONTENT.icons.map((text, i) => `<div class="icons shape-${i}"${on(i)}><span>${text}</span><span>${text}</span><span>${text}</span></div>`)),
  },
  httpcodes: {
    still: 4,
    hold: [30, 30, 30, 30, 30, 30],
    html: () => stack(CONTENT.codes.map(([code, name], i) => `<div${on(i)}><div class="big-text">${code}</div><div class="code-name">${name}</div></div>`)),
  },
  'text-diff': {
    still: 2,
    hold: [18, 18, 55],
    html: () =>
      `<div class="code">${CONTENT.diff
        .map((line) => {
          const [name, step] = { '-': ['removed', [1, 2]], '+': ['added', [2]] }[line[0]] ?? [];
          return name ? `<div class="${name}"${on(...step)}>${escape(line)}</div>` : `<div>${escape(line)}</div>`;
        })
        .join('')}</div>`,
  },
  regexlab: {
    still: 2,
    hold: [22, 22, 44],
    html: () => {
      const { source, flags, matches } = CONTENT.regex;
      const states = [[[0], `match 1 of ${matches.length}`], [[1], `match 2 of ${matches.length}`], [[0, 1], `${matches.length} matches`]];
      return `<div class="code"><div class="soft">/${source}/${flags}</div><div class="stack">${states.map(([marked, text], i) => `<div${on(i)}>${regexText(marked)}<div class="soft">${text}</div></div>`).join('')}</div></div>`;
    },
  },
  'json-prettify': {
    still: 1,
    hold: [26, 56],
    html: () => `<div class="code stack"><div${on(0)}>${CONTENT.json}</div><div${on(1)}>${JSON.stringify(JSON.parse(CONTENT.json), null, 2)}</div></div>`,
  },
  'jwt-decode': {
    still: 2,
    hold: [30, 30, 38],
    html: () => `<div class="code stack">${CONTENT.tokenSays.map((text, i) => `<div${on(i)}><div class="token">${tokenText(i)}</div><div class="says">${text}</div></div>`).join('')}</div>`,
  },
  'unit-converter': {
    still: 3,
    hold: [32, 32, 32, 32],
    html: () => stack(CONTENT.units.map(([from, to], i) => `<div${on(i)}><div class="from">${from} =</div><div class="to">${to}</div></div>`)),
  },
  'password-generator': {
    still: 2,
    hold: [24, 24, 46],
    html: () =>
      `<div class="middle">${stack(CONTENT.passwords.map(([text], i) => `<div class="password"${on(i)}>${escape(text)}</div>`))}<div class="bar"><i></i></div>${stack(CONTENT.passwords.map(([, word], i) => `<div class="strength"${on(i)}>${word}</div>`))}</div>`,
  },
  'quick-qr': {
    still: 2,
    hold: [8, 8, 90],
    // Dark on light in both themes, with a margin: not every scanner reads the reverse.
    html: () => `<div class="middle"><svg class="qr" viewBox="-4 -4 37 37"><path class="qr-tile" d="M-4-4h37v37h-37z"/><path${on(1, 2)} d="${qrPath(isCorner)}"/><path${on(2)} d="${qrPath((x, y) => !isCorner(x, y))}"/></svg></div>`,
  },
};

module.exports = { CONTENT, DEMOS, escape };
