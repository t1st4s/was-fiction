import { CFG } from './config.js';
import { iconSVG } from './icons.js';
import { ORDER, LABEL, MEANING, at, yr, niceDate, frac, born, out, early, isHit, stampWords, ideaCaption, low, root, deal, linesHit, slug, scene, ideaPath } from './model.js';
import { entries as duel, bar, UP, DOWN } from './quiz.js';
import { SIZES, drawIdea, drawBingo, drawBorn, drawTimeline, drawMap, drawChanges, changes, perBin, path, bands, BANDS, HEAD, span, split, NOW, TOP, GRIM } from './cards.js';
const $ = (i) => document.getElementById(i), esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const ROOT = new URL('.', document.baseURI).href;   // site address, read before an idea changes it
const THIS = NOW, ideas = await (await fetch('data/ideas.json')).json(), SHOWS = await (await fetch('data/shows.json')).json(), by = Object.fromEntries(ideas.map((i) => [i.id, i]));
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
const link = (u) => (/^https:\/\//.test(u || '') ? u : ''), 
  // A status is a link to the list of its ideas.
  LIST = 'See all ideas with this status', st = (s, c = '') => `<a${c && ` class="${c}"`} href="#status-${s}" data-st="${s}" title="${LIST}">${LABEL[s]}</a>`, tag = (s) => st(s, `tag s-${s}`);

$('legend').innerHTML = ORDER.map((s) => `<li>${tag(s)}<span>${MEANING[s]}</span></li>`).join('');
$('dotKey').innerHTML = ORDER.map(tag).join('');
$('ladder').innerHTML = ORDER.map((s) => `<li class="s-${s}"><h3>${st(s)}</h3>${MEANING[s]}</li>`).join('');

/* news */
const entries = ideas.flatMap((i) => i.log.filter((l) => l[1] !== 'idea').map((l) => ({ i, l }))).sort((a, b) => b.l[0].localeCompare(a.l[0]));
$('latest').innerHTML = entries.slice(0, 6).map(({ i, l }) => `<li><button data-id="${i.id}"><time>${niceDate(l[0]).replace(/^([a-z]{3})[a-z]*/i, '$1')}</time><span><b>${esc(i.name)}</b>${esc(l[2])}</span></button></li>`).join('');
$('watch').innerHTML = ideas.filter((i) => i.next).slice(0, 5).map((i) => `<li><button data-id="${i.id}">${iconSVG(i.icon)}<span><b>${esc(i.name)}</b>${esc(i.next)}</span></button></li>`).join('');

/* the game: a small copy of its chart, with no names, so that it gives no answer away */
{ const E = duel(ideas).filter((e) => e.gap).sort((a, b) => b.gap - a.gap), w = 520 / E.length, z = UP * 260 / (UP + DOWN); $('duel').innerHTML = E.map((e, k) => { const b = bar(e, 260), up = e.gap > 0; return `<rect x="${k * w}" y="${b.y + (up ? -2 : 2)}" width="${w * 0.72}" height="${b.h}" fill="${up ? '#fff' : '#FF3346'}"/>`; }).join('') + `<path d="M-16 ${z}H3000" stroke="#FFD92E" stroke-width="4"/>`; }

/* filters: they apply to the timeline, the chart and the table */
const F = { q: '', st: '', sort: 'old', t: '', all: false, long: false, col: '', down: false };
$('st').insertAdjacentHTML('beforeend', ORDER.map((s) => `<option value="${s}">${LABEL[s]}</option>`).join(''));
const roots = {}; ideas.forEach((i) => new Set(i.seen.map((s) => root(s[0]))).forEach((r) => { roots[r] = (roots[r] || 0) + 1; }));
const titles = Object.keys(roots).sort((a, b) => roots[b] - roots[a] || a.localeCompare(b));
// The title search also reads film and episode names: "Metalhead" finds Black Mirror.
const plain = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const names = Object.fromEntries(titles.map((t) => [t, plain([t, ...ideas.flatMap((i) => i.seen.map((s) => s[0])).filter((s) => root(s) === t)].join(' '))]));
const found = () => { const q = plain($('tq').value); return q ? titles.filter((t) => names[t].includes(q)).sort((a, b) => plain(b).includes(q) - plain(a).includes(q)) : titles; };
const lastChange = (r) => r.i.log.at(-1)[0], wait = (r) => Math.max(0, (out(r.i) ? yr(out(r.i)) : THIS) - r.y), real = (r) => (out(r.i) ? frac(out(r.i)) : 9999);
// One row per idea. With a title selected: one row per idea and film or episode of that title.
const order = (r) => r.y + (r.n || 0) / 100;
function list() {
  const show = SHOWS[F.t], R = ideas.filter((i) => !F.st || at(i).status === F.st).flatMap((i) => (F.t ? i.seen.filter((s) => root(s[0]) === F.t).map((s) => { const [t, y] = s, e = show ? t.slice(F.t.length + 2) : t; return { i, t: e, y, f: i.seen.indexOf(s), n: show ? show.findIndex((x) => x[0] === e) : 0 }; }) : [{ i, t: i.seen[0][0], y: born(i) }]));
  R.sort({ new: (a, b) => lastChange(b).localeCompare(lastChange(a)), old: (a, b) => order(a) - order(b) || real(a) - real(b), wait: (a, b) => wait(b) - wait(a), real: (a, b) => real(a) - real(b) || a.y - b.y }[F.sort]);
  // In film order, the episodes of one series stay together under its name.
  if (!F.t && F.sort === 'old') { const S = {}; R.forEach((r) => { const k = Object.keys(SHOWS).find((s) => r.t.startsWith(s + ': ')); if (k) { r.show = k; r.t = r.t.slice(k.length + 2); r.n = SHOWS[k].findIndex((e) => e[0] === r.t); S[k] = Math.min(S[k] ?? 9999, r.y); } }); R.sort((a, b) => (S[a.show] ?? a.y) - (S[b.show] ?? b.y) || (a.show || '').localeCompare(b.show || '') || order(a) - order(b)); }
  const G = new Map(); R.forEach((r) => { if (!G.has(r.t)) G.set(r.t, []); G.get(r.t).push(r); }); return [...G.values()].flat();
}

/* timeline */
let A = 1960, year = THIS, timer = 0;
const Z = THIS + 1, pct = (y) => Math.max(0, Math.min(100, (y - A) / (Z - A) * 100)), cut = (y) => (y >= THIS ? 100 : pct(y + 1));
$('year').max = THIS;
function drawRows() {
  // The start page shows the best-known ideas first. A filter, or the button below, shows the others.
  const all = list(), few = !F.t && !F.st && !F.long && all.length > 80, L = few ? all.filter((r) => TOP.includes(r.i.id)) : all; A = F.t && L.length ? Math.min(...L.map((r) => r.y), THIS - 12) - 1 : 1960; $('year').min = A;
  const gap = THIS - A > 40 ? 10 : THIS - A > 18 ? 5 : 2, T = []; for (let v = Math.ceil(A / gap) * gap; v <= THIS; v += gap) T.push(v);
  $('axis').innerHTML = `<div>${T.map((t, k) => `<span class="${k % 2 ? 'odd' : ''}" style="left:${pct(t)}%">${t}</span>`).join('')}</div>`;
  const G = []; L.forEach((r) => { const g = G.at(-1); if (g && g[0].t === r.t) g.push(r); else G.push([r]); });
  $('rows').innerHTML = G.map((g, k) => `${g[0].show && g[0].show !== G[k - 1]?.[0].show ? `<h2 class="show">${esc(g[0].show)} <button class="text" data-t="${esc(g[0].show)}">How much is real?</button></h2>` : ''}<div class="group${g[0].show ? ' ep' : ''}"><h3>${esc(g[0].t)} <span>${Math.min(...g.map((r) => r.y))}</span></h3><div>${g.map((r) => {
    const S = span(r).map((l) => [pct(frac(l[0])), l]);
    return `<button class="row" data-id="${r.i.id}" data-film="${r.f || 0}" data-y="${r.y}"><span class="who">${iconSVG(r.i.icon)}<b>${esc(r.i.short)}</b></span><span class="track"><span class="bars">${S.map(([a, l], k) => { const b = k + 1 < S.length ? S[k + 1][0] : 100; return b > a || k === S.length - 1 ? `<i class="s-${l[1]}" style="left:${Math.min(a, 99.4)}%;width:${Math.max(0.6, b - a)}%" title="${LABEL[l[1]]}, ${niceDate(l[0])}">${b - a > 14 ? yr(l[0]) : b - a > 7 ? `<s>${yr(l[0])}</s>` : ''}</i>` : ''; }).join('')}${r.i.log.filter((l) => l[1] === 'note' && yr(l[0]) >= Math.min(r.y, yr(span(r)[0][0])) && yr(l[0]) >= A).map((l) => `<u style="left:${pct(frac(l[0]))}%" title="${esc(niceDate(l[0]) + ': ' + l[2])}"></u>`).join('')}</span></span><span class="now"></span></button>`; }).join('')}</div></div>`).join('') || '<p class="empty">No idea matches. Pick another title or status.</p>';
  if (few) $('rows').insertAdjacentHTML('beforeend', `<p class="more"><button data-long>Show all ${all.length} ideas</button></p>`);
  const none = SHOWS[F.t] && !F.st ? SHOWS[F.t].filter((e) => !L.some((r) => r.t === e[0])).map((e) => e[0]) : [];
  if (none.length) $('rows').insertAdjacentHTML('beforeend', `<p class="none">No technology idea on file for: ${esc(none.join(', '))}.</p>`);
  setYear(Math.max(A, year));
}
function drawMapBox() {
  const L = list(); if (!F.t || F.st || L.length < 3) { $('map').innerHTML = ''; return; }
  const B = bands(L, year);
  if (!$('map').firstChild) $('map').innerHTML = '<div class="mhead"><h2></h2><div class="acts"><a class="btn dark" data-play href="play/">Play the game</a><button class="pri" data-map>Share this picture</button></div></div><div class="bands"></div>';
  $('map').querySelector('[data-play]').hidden = F.t !== 'Black Mirror';
  $('map').querySelector('h2').textContent = `How much of ${F.t} is already real?`;
  $('map').querySelector('.bands').innerHTML = BANDS.filter((s) => B[s].length).map((s) => `<section class="s-${s}"><h3>${HEAD[s]}</h3><ul>${B[s].map((e) => `<li><button data-id="${e.ideas[0].id}">${iconSVG(e.ideas[0].icon)}<span><b>${esc(e.t)}</b>${esc(e.ideas.map((i) => i.short).join(', '))}</span></button></li>`).join('')}</ul></section>`).join('');
}
function setYear(y) {
  year = y; $('year').value = y; $('yearOut').value = y; $('board').style.setProperty('--now', cut(y) + '%'); $('board').classList.toggle('past', y < THIS);
  document.querySelectorAll('#rows .row').forEach((r) => { const s = at(by[r.dataset.id], y).status, off = +r.dataset.y > y, n = r.lastElementChild; r.classList.toggle('off', off); n.className = 'now' + (s && !off ? ` tag s-${s}` : ''); n.textContent = s && !off ? LABEL[s] : ''; if (s && !off && y >= THIS) { n.dataset.st = s; n.title = LIST; } else { delete n.dataset.st; n.removeAttribute('title'); } });
  const ids = new Set(list().map((r) => r.i)), e = entries.filter((x) => yr(x.l[0]) <= y && ids.has(x.i))[0];
  $('event').innerHTML = e ? `<b>${niceDate(e.l[0])}</b> ${esc(e.l[2])}` : 'Nothing has left the screen yet.'; drawMapBox();
}
const stop = () => { clearInterval(timer); timer = 0; $('run').textContent = 'Play'; };
$('year').oninput = (e) => { stop(); setYear(+e.target.value); };
$('run').onclick = () => { if (timer) return stop(); setYear(year >= THIS ? A : year); $('run').textContent = 'Pause'; timer = setInterval(() => { setYear(year + 1); if (year >= THIS) stop(); }, F.t ? 600 : 260); };

/* table and chart */
// A click on a header sorts the table only. The sort menu above applies to the timeline too, and takes over again when it changes.
const waited = (r) => (early(r.i) ? 0 : wait(r));
const COLS = {
  name: ['Idea', '', (a, b) => a.i.name.localeCompare(b.i.name, 'en')],
  screen: ['On screen', 'num', (a, b) => a.y - b.y],
  status: ['Status', '', (a, b) => ORDER.indexOf(at(a.i).status) - ORDER.indexOf(at(b.i).status)],
  since: ['Since', 'num', (a, b) => at(a.i).date.localeCompare(at(b.i).date)],
  wait: ['Wait', 'num', (a, b) => waited(a) - waited(b) || !out(a.i) - !out(b.i)],
};
function table(L) {
  return `<table><thead><tr>${Object.entries(COLS).map(([k, [t, c]]) => `<th${c && ` class="${c}"`}${F.col === k ? ` aria-sort="${F.down ? 'descending' : 'ascending'}"` : ''}><button data-col="${k}">${t}</button></th>`).join('')}</tr></thead><tbody>${L.map((r) => { const i = r.i, s = at(i); return `<tr><td><a href="${ideaPath(i)}" data-id="${i.id}">${esc(i.name)}</a><small>${esc(r.show ? r.show + ': ' + r.t : r.t)}</small></td><td class="num">${r.y}</td><td>${tag(s.status)}</td><td class="num">${yr(s.date)}</td><td class="num">${waited(r)}${out(i) ? '' : '+'}</td></tr>`; }).join('')}</tbody></table><p class="note">Wait: years from the screen to the first real use. A plus sign means that it still waits. Zero means the same year, or that reality was first.</p>`;
}
/* chart of status changes: point at a dot to see all the dots of its idea, click to keep them */
let pin = '', lit = '', D = null, cur = 0, chartW = 0;
function drawChart() {
  const el = $('dots'), W = el.clientWidth; if (!W) return; chartW = W;
  const m = { l: 30, r: 6, t: 34, b: 30 }; D = changes([...new Set(list().map((r) => r.i))], W - m.l - m.r);
  const dy = Math.max(Math.min(30, 330 / D.max), W < 500 ? 7 : 12), H = m.t + m.b + Math.max(D.max * dy, 120), base = H - m.b, r = Math.min(D.cw, dy) / 2 - 1, R = Math.min(r, 9);
  D.dots.forEach((e) => { e.X = m.l + e.x; e.Y = base - (e.k - 0.5) * dy; }); D.R = R; cur = Math.max(0, Math.min(cur, D.dots.length - 1));
  let o = `<text x="0" y="14">${perBin(D.bin)}</text>` + D.counts.map((v) => { const y = base - (v - 0.5) * dy; return `<path d="M${m.l} ${y}H${W - m.r}" stroke="#ddd9cc"/><text x="${m.l - 8}" y="${y + 5}" text-anchor="end">${v}</text>`; }).join('');
  o += `<path d="M${m.l} ${base}H${W - m.r}" stroke="#15130C" stroke-width="3"/>${D.old ? `<text x="${m.l}" y="${base + 20}">Earlier</text>` : ''}`;
  o += D.ticks.filter(([, x]) => (!D.old || x > 72) && x < W - m.l - m.r - 14).map(([v, x]) => `<text x="${m.l + x}" y="${base + 20}" text-anchor="middle">${v}</text>`).join('');
  el.setAttribute('viewBox', `0 0 ${W} ${H}`); el.style.height = H + 'px';
  el.innerHTML = o + `<g class="all${R < 4 ? ' small' : ''}">${D.dots.map((e) => `<circle class="d-${e.s}" cx="${e.X}" cy="${e.Y}" r="${R}"/>`).join('')}</g><g id="lit"></g>`;
  light(pin);
}
function light(id) {
  lit = id; const P = id && D ? path(D.dots, id) : [], i = by[id]; $('dots').classList.toggle('on', P.length > 0);
  $('lit').innerHTML = P.length ? `<path d="M${P.map((e) => `${e.X} ${e.Y}`).join('L')}"/>${P.map((e) => `<circle class="d-${e.s}" cx="${e.X}" cy="${e.Y}" r="${Math.max(D.R * 1.35, 7)}"/>`).join('')}` : '';
  $('steps').innerHTML = P.length ? `<p><b>${esc(i.name)}</b></p><ol>${P.map((e) => `<li>${tag(e.s)} ${niceDate(e.d).replace(/^(\d+ )?([a-z]{3})[a-z]*/i, '$1$2')}</li>`).join('')}</ol>${pin === id ? `<p><button class="text" data-id="${id}">Read the full history</button> <button class="text" data-unpin>Show all ideas</button></p>` : ''}` : '<p>Point at a dot to follow one idea. Click or tap it to keep it, then share the chart.</p>';
}
function setPin(id) { pin = id; light(id); go(id ? `#chart-${id}` : home()); }
function near(e) {
  const b = $('dots').getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = null, d = Math.max(D.R + 5, e.pointerType === 'mouse' ? 12 : 24);
  D.dots.forEach((p) => { const q = Math.hypot(p.X - x, p.Y - y); if (q < d) { d = q; best = p; } }); return best;
}
$('dots').addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || !D) return; const p = near(e), id = p ? p.i.id : pin; $('dots').style.cursor = p ? 'pointer' : ''; if (id !== lit) light(id); });
$('dots').addEventListener('pointerleave', () => { if (lit !== pin) light(pin); });
$('dots').addEventListener('click', (e) => { if (!D) return; const p = near(e); if (p) cur = D.dots.indexOf(p); setPin(p && p.i.id !== pin ? p.i.id : ''); });
// Keyboard: the arrows go from dot to dot in time order, Enter keeps the idea, Escape shows all.
$('dots').addEventListener('keydown', (e) => {
  if (!D?.dots.length) return; const T = D.dots.slice().sort((a, b) => a.d.localeCompare(b.d)), k = T.indexOf(D.dots[cur]), v = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
  if (v) { const p = T[lit ? (k + v + T.length) % T.length : k]; cur = D.dots.indexOf(p); light(p.i.id); } else if (e.key === 'Enter' || e.key === ' ') setPin(lit === pin ? '' : lit); else if (e.key === 'Escape') setPin(''); else return; e.preventDefault();
});
$('dots').addEventListener('blur', () => { if (lit !== pin) light(pin); });
$('steps').addEventListener('click', (e) => { if ('unpin' in e.target.dataset) setPin(''); });
new ResizeObserver(() => { if ($('dots').clientWidth !== chartW) drawChart(); }).observe($('dots'));
function drawTable() {
  let L = list().filter(({ i }) => !F.q || (i.name + ' ' + i.short + ' ' + i.seen.map((s) => s[0]).join(' ')).toLowerCase().includes(F.q)); const total = L.length; if (F.col) { const by = COLS[F.col][2]; L.sort((a, b) => (F.down ? by(b, a) : by(a, b))); } if (!F.all) L = L.slice(0, 15);
  $('view').innerHTML = (F.t || F.st ? `<p class="note">Filter: ${esc([F.t, LABEL[F.st]].filter(Boolean).join(', '))}. <button class="text" data-clear>Show all ideas</button></p>` : '') + (L.length ? table(L) : '<p class="empty">No idea matches. Try another word.</p>') + (L.length < total ? `<p class="more"><button data-more>Show all ${total} ideas</button></p>` : '');
}
function draw() {
  const x = $('titles').scrollLeft; drawTitles(); $('titles').scrollLeft = x;
  if (pin && !list().some((r) => r.i.id === pin)) { pin = ''; if (/^#chart-/.test(location.hash)) go(home()); }
  drawRows(); drawChart(); drawTable();
}
$('view').addEventListener('click', (e) => { if ('more' in e.target.dataset) { F.all = true; drawTable(); } if ('clear' in e.target.dataset) { F.st = $('st').value = ''; pickTitle(''); } const c = e.target.dataset.col; if (c) { F.down = F.col === c && !F.down; F.col = c; drawTable(); $('view').querySelector(`[data-col=${c}]`).focus({ preventScroll: true }); } });
$('q').oninput = (e) => { F.q = e.target.value.trim().toLowerCase(); drawTable(); }; $('st').onchange = (e) => { F.st = e.target.value; draw(); if (!pin) go(home()); }; $('sort').onchange = (e) => { F.sort = e.target.value; F.col = ''; draw(); };
$('titles').onclick = (e) => { if (e.target.dataset.t !== undefined) pickTitle(e.target.dataset.t); };
function drawTitles() { const L = found(); $('titles').innerHTML = `<button data-t="" aria-pressed="${!F.t}">All titles</button>` + (L.map((t) => `<button data-t="${esc(t)}" aria-pressed="${F.t === t}">${esc(t)}</button>`).join('') || '<p role="status">No film or series with this name yet.</p>'); }
$('tq').oninput = () => { drawTitles(); $('titles').scrollLeft = 0; };
$('tq').onkeydown = (e) => { if (e.key !== 'Enter' || e.isComposing || !plain($('tq').value)) return; const t = found()[0]; if (t) { pickTitle(t); $('tq').blur(); } };

// The page of an idea or a film has its own heading. It goes back to the general one when the visitor moves on.
const H1 = document.querySelector('h1');
const heading = (t) => { if (H1.dataset.home && H1.dataset.own !== t) { H1.textContent = H1.dataset.home; delete H1.dataset.home; } };
function pickTitle(t) {
  heading(t);
  stop(); F.t = t; pin = ''; year = THIS; $('tq').value = ''; draw(); go(home());
  const box = $('titles'), on = box.querySelector('[aria-pressed=true]').getBoundingClientRect(), b = box.getBoundingClientRect();
  if (on.left < b.left || on.right > b.right) box.scrollLeft += on.left - b.left - (b.width - on.width) / 2;
}
// Shows the list of all ideas with one status. An open case file closes, and the list takes its place in the history.
function pickStatus(s) {
  stop(); F.st = $('st').value = s; F.t = F.q = $('q').value = $('tq').value = ''; F.all = true; pin = ''; year = THIS; draw(); go(home());
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  $('table').scrollIntoView(); $('table').querySelector('h2').focus({ preventScroll: true });
}
const home = () => (F.t ? '#' + slug(F.t) : F.st ? '#status-' + F.st : '#top');
// Each idea has its own address, /i/<id>/, so that the statistics can count it and Back closes it.
function go(path, push) { try { history[push ? 'pushState' : 'replaceState'](push ? { idea: true } : null, '', ROOT + path); } catch { /* previews without an address */ } }
const ideaAt = () => { const m = location.href.startsWith(ROOT) && /^i\/([\w-]+)(?:\/([\w-]+))?\/?(?:index\.html)?(?:[?#]|$)/.exec(location.href.slice(ROOT.length)); return m && by[m[1]] ? m[1] : ''; };
// The film in the address, such as i/ai-refuses-shutdown/terminator-2-judgment-day/. Without one: the first film.
const filmAt = (i) => Math.max(0, i.seen.findIndex((s) => location.href.slice(ROOT.length).split(/[?#]/)[0].split('/')[2] === slug(s[0])));
$('rows').addEventListener('click', (e) => { if ('long' in e.target.dataset) { F.long = true; const y = scrollY; drawRows(); scrollTo(0, y); return; } if (e.target.dataset.t) { pickTitle(e.target.dataset.t); $('board').scrollIntoView(); } });
$('map').addEventListener('click', (e) => { if ('map' in e.target.dataset) { stop(); share({ k: 'map' }); } });

/* bingo, a side game */
let n = 1, cells = deal(ideas, 1);
function drawCard() {
  const hit = linesHit(cells, THIS), win = new Set(hit.flat());
  $('grid').innerHTML = cells.map((i, k) => { const w = win.has(k) ? ' win' : ''; if (!i) return `<div class="here${w}"><b>${THIS}</b>You are here</div>`; const s = at(i).status, h = isHit(s); return `<button class="cell s-${s}${/\S{10}/.test(i.short) ? ' long' : ''}${h ? ' hit' : ''}${w}" data-id="${i.id}">${h ? `<span class="date">${yr(out(i))}</span>` : ''}${iconSVG(i.icon)}<em>${esc(i.short)}</em><small data-st="${s}" title="${LIST}">${LABEL[s]}</small></button>`; }).join('');
  document.querySelectorAll('.letters i').forEach((c, k) => c.classList.toggle('win', hit.some((l) => l.every((x) => x % 5 === k))));
}
function setCard(k, push) { n = k; cells = deal(ideas, n); drawCard(); if (push) go(`#card-${n}`); }
$('deal').onclick = () => setCard(2 + Math.floor(Math.random() * 9998), true);

/* born */
let bornYear = Math.max(1940, Math.min(2020, +store.get('wf-born') || 1990)); $('by').value = bornYear;
function drawBornList() {
  const { was: w, still } = split(ideas, bornYear);
  $('bornList').innerHTML = w.map((i) => `<li><button data-id="${i.id}">${iconSVG(i.icon)}<b>${esc(i.name)}</b><span class="date">${yr(out(i))}</span></button></li>`).join('');
  const wait = still.filter((i) => at(i).status === 'idea').slice(0, 8).map((i) => low(i.short)).join(', ');
  $('bornStill').textContent = `The red date is the year each one left the screen.${wait ? ` Still waiting with you: ${wait}, and more.` : ''}`;
}
const setBorn = (v) => { if (v < 1940 || v > 2020 || !v) return; bornYear = v; if (+$('by').value !== v) $('by').value = v; store.set('wf-born', v); drawBornList(); };
$('by').oninput = (e) => setBorn(+e.target.value); $('bm').onclick = () => setBorn(bornYear - 1); $('bp').onclick = () => setBorn(bornYear + 1);

/* case file */
// f is the film or episode to show. With a title selected, it is the first one of that title.
function openFile(id, push = true, f = Math.max(0, by[id]?.seen.findIndex((s) => root(s[0]) === F.t))) {
  const i = by[id]; if (!i) return; const s = at(i).status, [a, b, tone] = stampWords(i);
  $('fileBody').innerHTML = `<div class="fhead"><div class="fpic s-${s}">${iconSVG(i.icon)}<span class="fst ${tone}">${a}<br>${b}</span></div><div class="finfo"><div class="fbar"><span>Case ${String(i.case).padStart(3, '0')}</span><button class="x" data-close>Close</button></div><h2 id="fTitle">${esc(i.name)}</h2><p>${tag(s)}</p><p class="seen">On screen in ${i.seen.map((x) => `${esc(x[0])} (${+x[1]})`).join(', ')}</p></div></div>
  <div class="fbody"><div class="three"><p><b>On screen${i.seen.length > 1 ? `: ${esc(scene(i, f).t)}` : ''}</b>${esc(scene(i, f).text)}</p><p><b>Today</b>${esc(i.today)}</p><p><b>Still missing</b>${esc(i.gap)}</p></div>
  <div class="acts"><button class="pri" data-share="${i.id}" data-film="${f}">Share these dates</button></div>
  <ol class="hist">${i.log.slice().reverse().map((l) => `<li><time>${niceDate(l[0]).replace(/^([a-z]{3})[a-z]*/i, '$1')}</time>${l[1] === 'note' ? '<em>Update</em>' : tag(l[1])}<div>${esc(l[2])}${link(l[3]) ? `<small><a href="${esc(l[3])}" target="_blank" rel="noopener">${esc(new URL(l[3]).hostname.replace('www.', ''))}</a>${l[4] ? `, checked ${niceDate(l[4])}` : ', source not checked yet'}</small>` : l[1] === 'idea' ? '' : '<small>No source on file yet</small>'}</div></li>`).join('')}</ol></div>`;
  if (!$('file').open) $('file').showModal(); $('file').scrollTop = 0; if (push) go(ideaPath(i, f), true);
}
$('file').onclose = () => { document.title = 'was fiction'; if (H1.dataset.own === '') heading(null); if (!ideaAt()) return; if (history.state?.idea) history.back(); else go(home()); };
addEventListener('popstate', () => { const id = ideaAt(); if (id) openFile(id, false, filmAt(by[id])); else if ($('file').open) document.querySelectorAll('dialog[open]').forEach((d) => d.close()); });
document.addEventListener('click', (e) => { const t = e.target.closest('[data-st],[data-id],[data-share],[data-close]'); if (e.target.nodeName === 'DIALOG') return e.target.close(); if (!t) return; if (t.nodeName === 'A') { if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); } if (t.dataset.st) pickStatus(t.dataset.st); else if ('close' in t.dataset) t.closest('dialog').close(); else if (t.dataset.share) share({ k: 'idea', i: by[t.dataset.share], f: +t.dataset.film }); else openFile(t.dataset.id, true, +t.dataset.film || undefined); });

/* share */
let job = null, fmt = 'post', blob = null, saver = null, url = '';
const inClaude = !!window.claude?.use;
if (inClaude) window.claude.use('downloads').then((d) => { saver = d; $('sSave').hidden = !d; if (job && !d) note(); }).catch(() => {}); else $('sSave').hidden = false;
const note = (t = saver || !inClaude ? '' : 'Press and hold the image to save it.') => { $('sNote').textContent = t; };
const page = (j) => (!CFG.site ? '' : j.k === 'idea' ? `${CFG.site}/${ideaPath(j.i, j.f)}` : j.k === 'chart' && j.i ? `${CFG.site}/c/${j.i.id}/` : j.k === 'chart' && !F.t ? `${CFG.site}/#chart` : j.k === 'bingo' && n > 1 ? `${CFG.site}/#card-${n}` : (j.k === 'map' || j.k === 'time' || j.k === 'chart') && F.t ? `${CFG.site}/t/${slug(F.t)}/` : CFG.site);
function caption(j) {
  const u = page(j) ? '\n' + page(j) : '';
  if (j.k === 'idea') return ideaCaption(j.i, page(j), j.f);
  if (j.k === 'chart') return `${j.i ? `${j.i.name}: ${path(changes([j.i], 900).dots, j.i.id).map((e) => `${e.s === 'idea' ? 'on screen' : LABEL[e.s].toLowerCase()} in ${e.y}`).join(', ')}.` : `Every step ${F.t ? `of ${F.t} ` : ''}from fiction to real life, one dot at a time.`} Which idea is next?\n#WasFiction${u}`;
  if (j.k === 'born') return `I was born in ${bornYear}. Still science fiction that year: ${split(ideas, bornYear).was.filter((i) => !GRIM.includes(i.id)).slice(0, 4).map((i) => low(i.short)).join(', ')}. What about your year?\n#WasFiction${u}`;
  if (j.k === 'map') { const B = bands(list(), year), x = [...B.widespread, ...B.somewhere].slice(0, 3).map((e) => `${e.t} (${low(e.ideas[0].short)})`).join(', '); return `How much of ${F.t} is already real?${x ? ` Out in the world: ${x}.` : ''} Which one is next?\n#WasFiction${u}`; }
  if (j.k === 'time') return `${F.t ? F.t + ': when' : 'When'} science fiction became real. ${year < THIS ? 'The state of things in ' + year : 'Every date has a source'}. What comes next?\n#WasFiction${u}`;
  const h = linesHit(cells, THIS).length; return `Sci-fi bingo, ${THIS}. Reality calls ${h ? (h > 1 ? `bingo, ${h} times` : 'bingo') : 'no bingo yet'}. Which square is next?\n#WasFiction${u}`;
}
async function render() {
  const j = job, f = fmt, [W, H] = SIZES[f], c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), site = CFG.site.replace(/^https?:\/\//, '');
  await Promise.all(['WF Wide', 'WF Narrow', 'WF Text', 'WF Text Bold'].map((x) => document.fonts.load(`20px "${x}"`)));
  if (j.k === 'idea') drawIdea(g, W, H, j.i, site, j.f); else if (j.k === 'born') drawBorn(g, W, H, ideas, bornYear, site); else if (j.k === 'map') drawMap(g, W, H, list(), { year, title: F.t, site }); else if (j.k === 'chart') drawChanges(g, W, H, [...new Set(list().map((r) => r.i))], { pick: j.i?.id, title: F.t, site }); else if (j.k === 'time') drawTimeline(g, W, H, list(), { year, title: F.t, pick: !F.t && !F.st, site }); else drawBingo(g, W, H, cells, n, THIS, site);
  const b = await new Promise((r) => c.toBlob(r, 'image/png')); if (j !== job || f !== fmt) return; blob = b; URL.revokeObjectURL(url); url = URL.createObjectURL(b); $('pv').src = url;
  document.querySelectorAll('#fmt button').forEach((x) => x.setAttribute('aria-pressed', x.dataset.f === fmt));
  let ok = false; try { ok = !inClaude && navigator.canShare?.({ files: [file()] }); } catch { /* not supported */ } $('sNative').hidden = !ok;
}
const file = () => new File([blob], `was-fiction-${job.k === 'idea' ? job.i.id + (job.f ? '-' + slug(job.i.seen[job.f][0]) : '') : job.k === 'born' ? 'born-' + bornYear : job.k === 'chart' ? 'chart' + (job.i ? '-' + job.i.id : F.t ? '-' + slug(F.t) : '') : job.k === 'time' || job.k === 'map' ? (F.t ? slug(F.t) + '-' : '') + (job.k === 'map' ? 'how-real' : 'timeline-' + year) : 'card-' + n}-${fmt}.png`, { type: 'image/png' });
function nets() { const t = encodeURIComponent($('cap').value); $('nets').innerHTML = [['X', 'https://x.com/intent/post?text=' + t], ['Bluesky', 'https://bsky.app/intent/compose?text=' + t], ['WhatsApp', 'https://wa.me/?text=' + t], ['Threads', 'https://www.threads.net/intent/post?text=' + t], ...(CFG.site ? [['LinkedIn', 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(page(job))]] : [])].map(([a, b]) => `<a href="${esc(b)}" target="_blank" rel="noopener">Post on ${a}</a>`).join(''); }
// An idea with several films: one button for each film.
function films() { const S = job.k === 'idea' && job.i.seen.length > 1 ? job.i.seen : []; $('films').hidden = !S.length; const cut = (t) => (S.length > 3 ? t.replace(/^Black Mirror: /, '') : t); $('films').innerHTML = S.map((s, f) => `<button data-film="${f}" aria-pressed="${f === job.f}" title="${esc(s[0])}">${esc(cut(s[0]))}</button>`).join(''); }
$('films').onclick = (e) => { const f = e.target.dataset.film; if (!f || +f === job.f) return; job = { ...job, f: +f }; document.querySelectorAll('#films button').forEach((b) => b.setAttribute('aria-pressed', b === e.target)); $('cap').value = caption(job); nets(); note(); render(); };
function share(j) { job = j; films(); $('sTitle').textContent = { map: 'Share this picture', idea: 'Share these dates', born: 'Share your year', time: 'Share this timeline', chart: 'Share this chart', bingo: 'Share this card' }[j.k]; $('cap').value = caption(j); nets(); note(); $('pv').removeAttribute('src'); if (!$('share').open) $('share').showModal(); render(); }
$('fmt').onclick = (e) => { if (e.target.dataset.f) { fmt = e.target.dataset.f; render(); } }; $('cap').oninput = nets;
$('shareTime').onclick = () => { stop(); share({ k: 'time' }); }; $('shareChart').onclick = () => share({ k: 'chart', i: by[pin] }); $('shareCard').onclick = () => share({ k: 'bingo' }); $('shareBorn').onclick = () => share({ k: 'born' });
$('sNative').onclick = () => navigator.share({ files: [file()], text: $('cap').value }).catch(() => {});
$('sSave').onclick = async () => { if (!blob) return; const f = file(); try { if (saver) await saver.save({ filename: f.name, data: blob }); else { const a = document.createElement('a'); a.href = url; a.download = f.name; a.click(); } note('Image saved.'); } catch { note('The image was not saved. Press and hold it to save it.'); } };
$('sCopy').onclick = () => navigator.clipboard.writeText($('cap').value).then(() => note('Caption copied.'), () => { $('cap').select(); note('Caption selected. Copy it from the box.'); });

/* start */
function route() { const p = ideaAt(); if (p) return openFile(p, false, filmAt(by[p])); const h = location.hash.slice(1), c = /^card-(\d{1,5})$/.exec(h), d = /^chart-([\w-]+)$/.exec(h)?.[1], s = /^status-(\w+)$/.exec(h)?.[1]; if (ORDER.includes(s)) { if (s !== F.st || F.t) { pickStatus(s); document.fonts.ready.then(() => $('table').scrollIntoView()); } } else if (by[d]) { if (d === pin) return; if (!list().some((r) => r.i.id === d)) { F.t = ''; F.st = $('st').value = ''; draw(); } setPin(d); document.fonts.ready.then(() => $('chart').scrollIntoView()); } else if (c) { setCard(Math.max(1, +c[1])); $('bingo').open = true; $('bingo').scrollIntoView(); } else if (by[h]) { go(`i/${h}/`); openFile(h, false); } else { const t = titles.find((x) => slug(x) === h); if (t && t !== F.t) pickTitle(t); } }
const last = ideas.flatMap((i) => i.log.map((l) => l[4] || '')).sort().at(-1);
$('asof').innerHTML = `Last source check: ${niceDate(last)}.${CFG.repo ? ` <a href="${esc(CFG.repo)}">Suggest a change on GitHub</a>` : ''}`;
const contact = CFG.mail ? [`mailto:${CFG.mail}`, CFG.mail] : CFG.repo ? [`${CFG.repo}/issues`, 'write to us on GitHub'] : null;
if (contact) $('ask').innerHTML = ` Questions about your data: <a href="${esc(contact[0])}">${esc(contact[1])}</a>.`;
draw(); drawCard(); drawBornList(); route(); addEventListener('hashchange', route);
