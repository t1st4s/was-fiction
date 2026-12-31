// Stops a pull request that breaks the rules in README.md.
import { readFileSync } from 'node:fs';
import { readIdeas, sizes } from './data.mjs';
import { ICONS } from '../public/icons.js';
import { ORDER, at, ideaCaption, slug } from '../public/model.js';
import { entries, askable } from '../public/quiz.js';
const ideas = readIdeas(), shows = JSON.parse(readFileSync('public/data/shows.json', 'utf8')), bad = [], warn = [], ids = new Set(), cases = new Set();
const today = new Date().toISOString().slice(0, 10), DATE = /^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/, max = { name: 36, short: 18, screen: 96, today: 110, gap: 96, next: 80 };
const KEYS = ['id', 'case', 'name', 'short', 'icon', 'seen', 'screen', 'today', 'gap', 'next', 'log'];
let open = 0;
for (const i of ideas) {
  const no = (t) => bad.push(`${i.id}: ${t}`);
  for (const k of Object.keys(i)) if (!KEYS.includes(k)) no(`unknown field "${k}"`);
  if (!/^[a-z0-9-]+$/.test(i.id || '') || ids.has(i.id)) no('id is missing, badly formed or used twice'); ids.add(i.id);
  if (!Number.isInteger(i.case) || cases.has(i.case)) no('case number is missing or used twice'); cases.add(i.case);
  if (!ICONS[i.icon]) no(`icon "${i.icon}" is not in icons.js`);
  for (const [k, m] of Object.entries(max)) { if (k !== 'next' && !i[k]) no(`${k} is empty`); if ((i[k] || '').length > m) no(`${k} has ${i[k].length} characters, limit ${m}`); }
  if (!i.seen?.length || i.seen.some((s) => typeof s[0] !== 'string' || !Number.isInteger(s[1]))) { no('seen needs [title, year] pairs'); continue; }
  i.seen.forEach((s, f) => { if (!f && s[2]) no('the first film uses "screen", not its own text in "seen"'); if (f && !s[2]) no(`"${s[0]}" has no text in "seen"`); if ((s[2] || '').length > max.screen) no(`the text of "${s[0]}" has ${s[2].length} characters, limit ${max.screen}`); if (f && s[1] < i.seen[0][1]) no(`"${s[0]}" is older than the first film in "seen"`); });
  if (new Set(i.seen.map((s) => slug(s[0]))).size < i.seen.length) no('a film is in "seen" twice');
  const idea = (i.log || []).filter((l) => l[1] === 'idea'); if (idea.length !== 1) { no('the log needs exactly one "idea" entry'); continue; }
  for (const [t, y] of i.seen) for (const s of Object.keys(shows)) if (t.startsWith(s + ': ') && !shows[s].some((e) => s + ': ' + e[0] === t && e[1] === y)) no(`"${t}" (${y}) is not in shows.json`);
  if (+idea[0][0].slice(0, 4) !== Math.min(...i.seen.map((s) => s[1]))) no('the "idea" year is not the earliest year in "seen"');
  i.log.forEach(([d, s, t, u, c], k) => {
    if (!DATE.test(d)) no(`bad date "${d}"`); else if (d > today) no(`date ${d} is in the future`);
    if (k && d.slice(0, 4) < i.log[k - 1][0].slice(0, 4) || k && d.length > 4 && i.log[k - 1][0].length > 4 && d < i.log[k - 1][0]) no(`log is out of order at ${d}`);
    if (![...ORDER, 'note'].includes(s)) no(`unknown status "${s}"`); if (!t || t.length > 110) no(`text at ${d} is empty or over 110 characters`);
    if (u && !/^https:\/\/[^\s"<>]+$/.test(u)) no(`source at ${d} must be an https link`);
    if (s !== 'idea' && s !== 'note' && !u) no(`status change at ${d} has no source`); if (s === 'note' && !u) warn.push(`${i.id}: note at ${d} has no source`);
    if (c && (!/^\d{4}-\d{2}-\d{2}$/.test(c) || c > today)) no(`check date "${c}" is wrong`); if (u && !c) open++;
  });
  i.seen.forEach((s, f) => { const n = ideaCaption(i, '', f).length; if (n > 250) no(`share caption for "${s[0]}" has ${n} characters, limit 250`); });
  if (!at(i).status) no('has no status');
}
// The game needs one idea that is still fiction, and enough questions on both sides for each round.
{ const E = entries(ideas), A = askable(E), real = A.filter((e) => e.gap < 0).length; if (!E.some((e) => e.gap === null)) bad.push('game: no Black Mirror idea is still fiction, change the last question in quiz.js'); if (real < 6 || A.length - real < 5 || A.length < 11) bad.push('game: not enough Black Mirror ideas for a round'); }
for (const [f, n] of sizes()) if (n > 60000) bad.push(`${f}: ${n} bytes, limit 60000. Move its last ideas to the next file`);
warn.forEach((w) => console.log('Warning ', w)); console.log(`${ideas.length} ideas read. Sources not checked yet: ${open}.`);
if (bad.length) { console.error('\n' + bad.map((b) => 'Error    ' + b).join('\n')); process.exit(1); } console.log('All rules pass.');
