// The game "Which came first?": the questions of a round, and the bars that show the answers.
// It has no data of its own. All facts come from the log of each idea.
import { ORDER, yr, scene } from './model.js';
export const SHOW = 'Black Mirror', GAME = `Which came first: ${SHOW} or real life?`, ROUND = 10;
// Real events with victims stay out of the questions. They stay in the chart and in the list of answers.
const SKIP = ['filming-not-helping'];
// One entry per idea, with the first episode that shows it. "gap" is the number of years from the episode to the first
// successful test or first real use: 12 = the episode was first, -9 = real life was first, null = still fiction.
export function entries(ideas) {
  return ideas.flatMap((i) => {
    const f = i.seen.findIndex((s) => s[0].startsWith(SHOW + ': ')); if (f < 0) return [];
    const { t, y, text } = scene(i, f), hit = i.log.filter((l) => ORDER.indexOf(l[1]) > 0).sort((a, b) => a[0].localeCompare(b[0]))[0] || null;
    return [{ i, f, ep: t.slice(SHOW.length + 2), y, text, hit, gap: hit ? yr(hit[0]) - y : null }];
  }).sort((a, b) => a.y - b.y || a.i.case - b.i.case);
}
// Episodes of the same year as the real event are not asked: the data has no exact date for the episodes.
export const askable = (E) => E.filter((e) => e.gap && !SKIP.includes(e.i.id));
const FIRST = ['child-tracker', 'forced-ads', 'online-pile-on', 'griefbot', 'webcam-blackmail', 'virtual-politician', 'robot-bees', 'implant-support', 'deepfake'], LAST = ['block-person', 'mind-reading', 'robot-dog'];
// Round 1 is hand-picked. Every other number is a repeatable shuffle, so a shared link gives the same questions.
export function round(ideas, n) {
  const E = entries(ideas), by = Object.fromEntries(E.map((e) => [e.i.id, e])), fiction = E.filter((e) => e.gap === null);
  if (n === 1 && FIRST.every((x) => by[x]?.gap) && by[LAST[0]]?.gap === null && by[LAST[1]] && by[LAST[2]]) return { ask: FIRST.map((x) => by[x]), last: [LAST[1], LAST[0], LAST[2]].map((x) => by[x]) };
  let s = n * 2654435761 >>> 0;
  const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const mix = (a) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  const all = askable(E), real = mix(all.filter((e) => e.gap < 0)), film = mix(all.filter((e) => e.gap > 0)), r = 4 + Math.floor(rnd() * 3);
  const ask = mix([...real.slice(0, r), ...film.slice(0, ROUND - 1 - r)]), rest = mix(all.filter((e) => !ask.includes(e)));
  return { ask, last: mix([mix(fiction)[0], ...rest.slice(0, 2)]) };
}
export const years = (n) => `${Math.abs(n)} year${Math.abs(n) === 1 ? '' : 's'}`;
export const who = (e) => (e.gap === null ? 'Still fiction' : e.gap > 0 ? 'The episode was first' : e.gap < 0 ? 'Real life was first' : 'The same year');
export const TITLES = [[10, 'You wrote the episodes'], [8, 'Time traveller'], [6, 'Suspiciously well informed'], [4, 'As good as a coin'], [2, 'You still think it is fiction'], [0, 'Wrong with real talent']];
export const rank = (n) => TITLES.find((t) => n >= t[0])[1];
// Three periods of the series: how many ideas had already worked in real life when the episode came out.
export function periods(E) {
  return [[2011, 2014], [2016, 2019], [2023, 9999]].map(([a, b]) => { const L = E.filter((e) => e.y >= a && e.y <= b); return { from: a, to: Math.max(...L.map((e) => e.y)), list: L.sort((p, q) => (q.gap ?? 99) - (p.gap ?? 99)), n: L.filter((e) => e.gap !== null && e.gap < 0).length }; }).filter((p) => p.list.length);
}
// Geometry of the bars, for the page and for the share image: up = the episode was first, down = real life was first.
export const UP = 14, DOWN = 27;
export function bar(e, h, least = 5) { const u = h / (UP + DOWN), zero = UP * u; return e.gap === null ? { y: 0, h: zero } : e.gap > 0 ? { y: zero - Math.max(e.gap * u, least), h: Math.max(e.gap * u, least) } : { y: zero, h: Math.max(-e.gap * u, least) }; }
