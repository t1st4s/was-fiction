// Reads the case log. The status of an idea is never stored: it is the last status in its log.
export const ORDER = ['idea', 'possible', 'somewhere', 'widespread'];
export const LABEL = { idea: 'Idea', possible: 'Possible', somewhere: 'Somewhere', widespread: 'Widespread' };
export const MEANING = {
  idea: 'Only on screen.',
  possible: 'Shown to work in a lab, a demo or a trial.',
  somewhere: 'Real people use it outside a test, in at least one place.',
  widespread: 'Easy for ordinary people to get and use.',
};
const M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const yr = (d) => +d.slice(0, 4);
export const niceDate = (d) => { const [y, m, day] = d.split('-'); return `${day ? +day + ' ' : ''}${m ? M[m - 1] + ' ' : ''}${y}`; };
export const frac = (d) => { const [y, m] = d.split('-'); return +y + (m ? (m - 1) / 12 : 0); };
export const step = (i, s) => i.log.find((l) => l[1] === s);
export function at(i, year = 9999) {
  let out = null;
  for (const l of i.log) if (l[1] !== 'note' && yr(l[0]) <= year && !(l[1] === 'idea' && out)) out = l;
  return out ? { status: out[1], date: out[0] } : { status: null, date: null };
}
export const born = (i) => yr(step(i, 'idea')[0]);
// Some ideas were in use before the film or episode came out.
export const early = (i) => !!out(i) && yr(out(i)) < born(i);
// The date an idea left the screen: its first use outside a test.
export const out = (i) => (step(i, 'somewhere') || step(i, 'widespread') || [null])[0];
export const isHit = (s) => s === 'somewhere' || s === 'widespread';
export function stampWords(i) {
  const s = at(i);
  if (early(i)) return ['Reality first', 'in ' + yr(out(i)), 'red'];
  if (isHit(s.status)) return ['Was fiction', 'until ' + yr(out(i)), 'red'];
  if (s.status === 'possible') return ['Possible', 'since ' + yr(s.date), 'ink'];
  return ['Still fiction', 'since ' + yr(s.date), 'blank'];
}
export const low = (t) => (/^(AI|Face ID)/.test(t) ? t : t[0].toLowerCase() + t.slice(1));
export const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// One film or episode of an idea. The first one uses "screen", the others have their own text in "seen".
export const scene = (i, f = 0) => ({ t: i.seen[f][0], y: i.seen[f][1], text: i.seen[f][2] || i.screen });
export const firstSeen = (i) => `First on screen: ${i.seen[0][0]}, ${i.seen[0][1]}`;
// Address of an idea. A film other than the first has its own address, so a shared link shows its card.
export const ideaPath = (i, f = 0) => `i/${i.id}/${f ? slug(i.seen[f][0]) + '/' : ''}`;
export function ideaCaption(i, url = '', f = 0) {
  const s = at(i), w = early(i) ? `Reality was first, in ${yr(out(i))}.` : isHit(s.status) ? `Was fiction until ${yr(out(i))}.` : s.status === 'possible' ? `Possible since ${yr(s.date)}, but not in use yet.` : 'Still fiction.';
  return `${i.name}. ${i.seen[f][0]}, ${i.seen[f][1]}.${f ? ` ${firstSeen(i)}.` : ''} ${w}\n${i.today}\n#WasFiction${url ? '\n' + url : ''}`;
}
// Series and film families: their episodes and sequels share one filter and one page.
export const SERIES = ['Doctor Who', 'Futurama', 'Love, Death & Robots', 'Star Trek', 'The Jetsons', 'The Simpsons', 'The Twilight Zone', 'Westworld', 'Years and Years'];
export function root(t) {
  for (const k of ['Terminator', 'Blade Runner', 'Back to the Future', 'Black Mirror']) if (t.includes(k)) return k;
  if (['The Empire Strikes Back', 'Return of the Jedi'].includes(t)) return 'Star Wars';
  for (const k of [...SERIES, 'Star Wars', 'Mission: Impossible']) if (t === k || t.startsWith(k + ':') || t.startsWith(k + ' ')) return k;
  return t.startsWith('2001') ? '2001' : t;
}
export const LINES = (() => { const L = []; for (let r = 0; r < 5; r++) L.push([0, 1, 2, 3, 4].map((c) => r * 5 + c)); for (let c = 0; c < 5; c++) L.push([0, 1, 2, 3, 4].map((r) => r * 5 + c)); L.push([0, 6, 12, 18, 24], [4, 8, 12, 16, 20]); return L; })();
// 24 ideas around the year square. Card 1 is hand-picked, every other number is a repeatable shuffle.
const FIRST = ['griefbot', 'robotaxi', 'hoverboard', 'chess', 'brain-plug', 'invisibility', 'deepfake', 'ai-lover', 'social-score', 'moon-trip', 'translator', 'robot-servant', null, 'video-call', 'de-extinction', 'robot-dog', 'record-everything', 'chosen-baby', 'pocket-phone', 'memory-erase', 'face-recognition', 'time-travel', 'autonomous-weapons', 'precrime', 'teleport'];
export function deal(ideas, n) {
  const by = Object.fromEntries(ideas.map((i) => [i.id, i]));
  if (n === 1 && FIRST.every((x) => !x || by[x])) return FIRST.map((x) => (x ? by[x] : null));
  let s = n * 2654435761 >>> 0;
  const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const a = ideas.slice().sort((x, y) => x.case - y.case);
  for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; }
  const c = a.slice(0, 24); c.splice(12, 0, null); return c;
}
export const linesHit = (cells, year) => LINES.filter((l) => l.every((k) => !cells[k] || isHit(at(cells[k], year).status)));
