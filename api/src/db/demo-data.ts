// Sample class: 28 fictional pupils, 15 children's books, ~90 reading records, a few loans.
// Same data as the old web/js/demo.js (same seeded generator), so the demo looks the same.
import { daysAgo } from '../normalize.js';
import type { StateSnapshot } from '../schemas.js';

const NAMES = [
  'Ana Krasniqi', 'Ardit Berisha', 'Arbër Hoxha', 'Blerta Gashi', 'Besa Shehu', 'Dea Kola',
  'Drin Morina', 'Elira Bajrami', 'Era Leka', 'Erion Malaj', 'Fjolla Rexhepi', 'Gent Kastrati',
  'Hana Lika', 'Ilir Prifti', 'Jon Basha', 'Kaltrina Zeqiri', 'Klea Mema', 'Leart Daci',
  'Lorik Hasani', 'Mira Topalli', 'Noel Gjoni', 'Orges Vata', 'Rina Cela', 'Sara Duka',
  'Tea Muça', 'Uran Kryeziu', 'Vesa Bregu', 'Zana Lushi',
];

// f = vajzë, m = djalë (same order as NAMES)
const GENDERS = 'fmmfffmffmfmfmmffmmfmmfffmff';

const BOOKS: [string, string][] = [
  ['Princi i Vogël', 'Antoine de Saint-Exupéry'], // b1 — the current class book
  ['Pinoku', 'Carlo Collodi'], // b2 — class book
  ['Pipi Çorapegjata', 'Astrid Lindgren'],
  ['Matilda', 'Roald Dahl'],
  ['Çarli dhe fabrika e çokollatës', 'Roald Dahl'],
  ['Heidi', 'Johanna Spyri'],
  ['Liza në botën e çudirave', 'Lewis Carroll'],
  ['Magjistari i Ozit', 'L. Frank Baum'],
  ['Tregime të moçme shqiptare', 'Mitrush Kuteli'],
  ['Përralla nga Vëllezërit Grim', 'Jacob dhe Wilhelm Grimm'],
  ['Mbretëresha e borës', 'Hans Christian Andersen'],
  ['Peter Pan', 'J. M. Barrie'],
  ['Kësulëkuqja', ''], // b13 — class book (no author: shows author is optional)
  ['Përralla popullore shqiptare', ''],
  ['Uini Pu', 'A. A. Milne'],
];

// Small seeded random generator so the demo always looks the same.
function rng(seed: number) {
  return function () {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildDemo(): StateSnapshot {
  const r = rng(3021);
  const pupils = NAMES.map((name, i) => ({
    id: 'p' + (i + 1),
    name,
    gender: GENDERS[i] as 'f' | 'm',
    colorIndex: i % 8,
    createdAt: daysAgo(75),
  }));
  const books = BOOKS.map(([title, author], i) => ({ id: 'b' + (i + 1), title, author, createdAt: daysAgo(70 - i * 3) }));

  // Three pupils with no new book in the last 15 days (for the encouragement hint).
  const quiet = new Set(['p7', 'p20', 'p26']);
  const reads: StateSnapshot['reads'] = [];
  const seen = new Set<string>();
  const add = (p: string, b: string, d: number) => {
    const k = p + '|' + b;
    if (seen.has(k)) return;
    seen.add(k);
    reads.push({ pupilId: p, bookId: b, date: daysAgo(d) });
  };

  pupils.forEach((p) => r() < 0.93 && add(p.id, 'b13', 50)); // Kësulëkuqja, together
  pupils.forEach((p) => r() < 0.72 && add(p.id, 'b2', 34)); // Pinoku, together
  pupils.forEach((p) => !quiet.has(p.id) && r() < 0.6 && add(p.id, 'b1', 3 + Math.floor(r() * 8))); // Princi i Vogël, now

  const solo = ['b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'b9', 'b10', 'b11', 'b12', 'b14', 'b15'];
  pupils.forEach((p) => {
    const k = Math.floor(r() * 3);
    for (let i = 0; i < k; i++) {
      const b = solo[Math.floor(r() * solo.length)];
      add(p.id, b, quiet.has(p.id) ? 18 + Math.floor(r() * 40) : 1 + Math.floor(r() * 58));
    }
  });
  // Everyone except the three "quiet" pupils has read something in the last two weeks.
  const recent = daysAgo(14);
  pupils.forEach((p) => {
    if (quiet.has(p.id) || reads.some((x) => x.pupilId === p.id && x.date >= recent)) return;
    const free = solo.filter((b) => !seen.has(p.id + '|' + b));
    add(p.id, free[Math.floor(r() * free.length)], 1 + Math.floor(r() * 12));
  });
  reads.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

  // A few class-library books at home right now (one of them for a while).
  const loans: StateSnapshot['loans'] = [];
  ([['p2', 2], ['p5', 6], ['p9', 1], ['p14', 9], ['p20', 25], ['p23', 4]] as const).forEach(([pid, d]) => {
    const b = solo.find((x) => !seen.has(pid + '|' + x) && !loans.some((l) => l.bookId === x));
    if (b) loans.push({ bookId: b, pupilId: pid, date: daysAgo(d) });
  });

  return {
    pupils,
    books,
    reads,
    loans,
    settings: { className: '3B', goal: 150, isDemo: true, lastBookId: 'b1' },
  };
}
