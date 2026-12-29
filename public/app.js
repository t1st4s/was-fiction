import { CFG } from './config.js';
import { iconSVG } from './icons.js';
import { ORDER, LABEL, MEANING, at, yr, niceDate, frac, born, out, early, isHit, stampWords, ideaCaption, low, root, deal, linesHit, slug, scene, ideaPath } from './model.js';
import { SIZES, drawIdea, drawBingo, drawBorn, drawTimeline, drawMap, bands, BANDS, HEAD, span, split, NOW } from './cards.js';
const $ = (i) => document.getElementById(i), esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const ROOT = new URL('.', document.baseURI).href;   // site address, read before an idea changes it
const THIS = NOW, ideas = await (await fetch('data/ideas.json')).json(), SHOWS = await (await fetch('data/shows.json')).json(), by = Object.fromEntries(ideas.map((i) => [i.id, i]));
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
const link = (u) => (/^https:\/\//.test(u || '') ? u : ''), tag = (s) => `<span class="tag s-${s}">${LABEL[s]}</span>`;

$('legend').innerHTML = ORDER.map((s) => `<li>${tag(s)}<span>${MEANING[s]}</span></li>`).join('');
$('ladder').innerHTML = ORDER.map((s) => `<li class="s-${s}"><h3>${LABEL[s]}</h3>${MEANING[s]}</li>`).join('');

/* news */
const entries = ideas.flatMap((i) => i.log.filter((l) => l[1] !== 'idea').map((l) => ({ i, l }))).sort((a, b) => b.l[0].localeCompare(a.l[0]));
$('latest').innerHTML = entries.slice(0, 6).map(({ i, l }) => `<li><button data-id="${i.id}"><time>${niceDate(l[0]).replace(/^([a-z]{3})[a-z]*/i, '$1')}</time><span><b>${esc(i.name)}</b>${esc(l[2])}</span></button></li>`).join('');
$('watch').innerHTML = ideas.filter((i) => i.next).slice(0, 5).map((i) => `<li><button data-id="${i.id}">${iconSVG(i.icon)}<span><b>${esc(i.name)}</b>${esc(i.next)}</span></button></li>`).join('');

/* filters: they apply to the timeline, the chart and the table */
const F = { q: '', st: '', sort: 'old', t: '', all: false };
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
  const L = list(); A = F.t && L.length ? Math.min(...L.map((r) => r.y), THIS - 12) - 1 : 1960; $('year').min = A;
  const gap = THIS - A > 40 ? 10 : THIS - A > 18 ? 5 : 2, T = []; for (let v = Math.ceil(A / gap) * gap; v <= THIS; v += gap) T.push(v);
  $('axis').innerHTML = `<div>${T.map((t, k) => `<span class="${k % 2 ? 'odd' : ''}" style="left:${pct(t)}%">${t}</span>`).join('')}</div>`;
  const G = []; L.forEach((r) => { const g = G.at(-1); if (g && g[0].t === r.t) g.push(r); else G.push([r]); });
  $('rows').innerHTML = G.map((g, k) => `${g[0].show && g[0].show !== G[k - 1]?.[0].show ? `<h2 class="show">${esc(g[0].show)} <button class="text" data-t="${esc(g[0].show)}">How much is real?</button></h2>` : ''}<div class="group${g[0].show ? ' ep' : ''}"><h3>${esc(g[0].t)} <span>${Math.min(...g.map((r) => r.y))}</span></h3><div>${g.map((r) => {
    const S = span(r).map((l) => [pct(frac(l[0])), l]);
    return `<button class="row" data-id="${r.i.id}" data-film="${r.f || 0}" data-y="${r.y}"><span class="who">${iconSVG(r.i.icon)}<b>${esc(r.i.short)}</b></span><span class="track"><span class="bars">${S.map(([a, l], k) => { const b = k + 1 < S.length ? S[k + 1][0] : 100; return b > a || k === S.length - 1 ? `<i class="s-${l[1]}" style="left:${Math.min(a, 99.4)}%;width:${Math.max(0.6, b - a)}%" title="${LABEL[l[1]]}, ${niceDate(l[0])}">${b - a > 14 ? yr(l[0]) : b - a > 7 ? `<s>${yr(l[0])}</s>` : ''}</i>` : ''; }).join('')}${r.i.log.filter((l) => l[1] === 'note' && yr(l[0]) >= Math.min(r.y, yr(span(r)[0][0])) && yr(l[0]) >= A).map((l) => `<u style="left:${pct(frac(l[0]))}%" title="${esc(niceDate(l[0]) + ': ' + l[2])}"></u>`).join('')}</span></span><span class="now"></span></button>`; }).join('')}</div></div>`).join('') || '<p class="empty">No idea matches. Pick another title or status.</p>';
  const none = SHOWS[F.t] && !F.st ? SHOWS[F.t].filter((e) => !L.some((r) => r.t === e[0])).map((e) => e[0]) : [];
  if (none.length) $('rows').insertAdjacentHTML('beforeend', `<p class="none">No technology idea on file for: ${esc(none.join(', '))}.</p>`);
  setYear(Math.max(A, year));
}
function drawMapBox() {
  const L = list(); if (!F.t || F.st || L.length < 3) { $('map').innerHTML = ''; return; }
  const B = bands(L, year);
  if (!$('map').firstChild) $('map').innerHTML = '<div class="mhead"><h2></h2><button class="pri" data-map>Share this picture</button></div><div class="bands"></div>';
  $('map').querySelector('h2').textContent = `How much of ${F.t} is already real?`;
  $('map').querySelector('.bands').innerHTML = BANDS.filter((s) => B[s].length).map((s) => `<section class="s-${s}"><h3>${HEAD[s]}</h3><ul>${B[s].map((e) => `<li><button data-id="${e.ideas[0].id}">${iconSVG(e.ideas[0].icon)}<span><b>${esc(e.t)}</b>${esc(e.ideas.map((i) => i.short).join(', '))}</span></button></li>`).join('')}</ul></section>`).join('');
}
function setYear(y) {
  year = y; $('year').value = y; $('yearOut').value = y; $('board').style.setProperty('--now', cut(y) + '%'); $('board').classList.toggle('past', y < THIS);
  document.querySelectorAll('#rows .row').forEach((r) => { const s = at(by[r.dataset.id], y).status, off = +r.dataset.y > y, n = r.lastElementChild; r.classList.toggle('off', off); n.className = 'now' + (s && !off ? ` tag s-${s}` : ''); n.textContent = s && !off ? LABEL[s] : ''; });
  const ids = new Set(list().map((r) => r.i)), e = entries.filter((x) => yr(x.l[0]) <= y && ids.has(x.i))[0];
  $('event').innerHTML = e ? `<b>${niceDate(e.l[0])}</b> ${esc(e.l[2])}` : 'Nothing has left the screen yet.'; drawMapBox();
}
const stop = () => { clearInterval(timer); timer = 0; $('run').textContent = 'Play'; };
$('year').oninput = (e) => { stop(); setYear(+e.target.value); };
$('run').onclick = () => { if (timer) return stop(); setYear(year >= THIS ? A : year); $('run').textContent = 'Pause'; timer = setInterval(() => { setYear(year + 1); if (year >= THIS) stop(); }, F.t ? 600 : 260); };

/* table and chart */
function table(L) {
  return `<table><thead><tr><th>Idea</th><th class="num">On screen</th><th>Status</th><th class="num">Since</th><th class="num">Wait</th></tr></thead><tbody>${L.map((r) => { const i = r.i, s = at(i); return `<tr><td><button data-id="${i.id}">${esc(i.name)}</button><small>${esc(r.show ? r.show + ': ' + r.t : r.t)}</small></td><td class="num">${r.y}</td><td>${tag(s.status)}</td><td class="num">${yr(s.date)}</td><td class="num">${early(i) ? 0 : wait(r)}${out(i) ? '' : '+'}</td></tr>`; }).join('')}</tbody></table><p class="note">Wait: years from the screen to the first real use. A plus sign means that it still waits. Zero means the same year, or that reality was first.</p>`;
}
function waitChart(L) {
  const el = $('wait'); if (!el) return; const W = el.clientWidth, H = el.clientHeight, m = { l: 34, r: 12, t: 26, b: 40 }, x0 = A, x1 = THIS + 1, yM = (THIS - A) * 1.04, sx = THIS - A > 40 ? 10 : 5, sy = THIS - A > 40 ? 10 : 5;
  const X = (v) => m.l + (v - x0) / (x1 - x0) * (W - m.l - m.r), Y = (v) => H - m.b - v / yM * (H - m.t - m.b), small = W < 600, r = small ? 6 : 8;
  let o = ''; for (let v = 0; v <= yM; v += sy) o += `<path d="M${m.l} ${Y(v)}H${W - m.r}" stroke="${v ? '#ddd9cc' : '#15130C'}" stroke-width="${v ? 1 : 3}"/><text x="${m.l - 7}" y="${Y(v) + 5}" text-anchor="end">${v}</text>`;
  for (let v = Math.ceil(x0 / sx) * sx; v <= THIS; v += small && sx === 10 ? 20 : sx) o += `<text x="${X(v)}" y="${H - m.b + 20}" text-anchor="${v === x0 ? 'start' : 'middle'}">${v}</text>`;
  o += `<text x="${W - m.r}" y="${H - 4}" text-anchor="end">Year on screen</text><text x="0" y="14">Years of waiting</text><path d="M${X(x0)} ${Y(THIS - x0)}L${X(THIS)} ${Y(0)}" stroke="#D9182B" stroke-width="3"/>`;
  const P = L.filter((r) => r.y >= x0).map((r) => ({ r, i: r.i, x: X(r.y), y: Y(wait(r)) })), seen = {};
  P.sort((a, b) => a.y - b.y).forEach((p) => { const k = Math.round(p.x) + ':' + Math.round(p.y), G = (seen[k] = seen[k] || []); p.x += G.length * (r * 2 + 3); G.push(p); });
  Object.values(seen).forEach((G) => { G.at(-1).name = [...new Set(G.map((p) => p.i.short))].join(', '); });
  const B = P.map((p) => [p.x - r, p.y - r, p.x + r, p.y + r]), font = small ? 13 : 15; const line = (x) => Y(THIS - (x0 + (x - m.l) / (W - m.l - m.r) * (x1 - x0)));
  const c = document.createElement('canvas').getContext('2d'); c.font = `${font}px "WF Narrow"`;
  const hits = (b) => b[0] < m.l || b[2] > W || b[1] < 18 || b[3] > H - m.b || B.some((q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]) || [0, .2, .4, .6, .8, 1].map((k) => b[0] + k * (b[2] - b[0])).some((x) => line(x) > b[1] - 1 && line(x) < b[3] + 1);
  P.forEach((p) => { if (!p.name) return; const w = c.measureText(p.name).width, g = r + 4; for (const [dx, dy, a] of [[g, 5, 'start'], [-g, 5, 'end'], [g, -9, 'start'], [-g, 19, 'end'], [0, -g - 2, 'middle'], [0, g + 11, 'middle'], [g, 17, 'start'], [-g, 28, 'end']]) { const l = p.x + dx - (a === 'end' ? w : a === 'middle' ? w / 2 : 0), b = [l - 2, p.y + dy - font + 2, l + w + 2, p.y + dy + 4]; if (!hits(b)) { B.push(b); p.t = `<text class="lb" style="font-size:${font}px" x="${p.x + dx}" y="${p.y + dy}" text-anchor="${a}">${esc(p.name)}</text>`; break; } } });
  o += P.map((p) => { const s = at(p.i).status; return `<g class="p" tabindex="0" role="button" data-id="${p.i.id}" aria-label="${esc(p.i.name)}, ${wait(p.r)} years"><title>${esc(p.i.name)}: ${wait(p.r)} years${out(p.i) ? '' : ' and counting'}</title><circle cx="${p.x}" cy="${p.y}" r="${r + 9}" fill="transparent" stroke="none"/><circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${{ idea: '#fff', possible: '#ADA6FA', somewhere: '#6F62EE', widespread: '#2416B8' }[s]}" stroke="#15130C" stroke-width="2"/>${p.t || ''}</g>`; }).join('');
  el.setAttribute('viewBox', `0 0 ${W} ${H}`); el.innerHTML = o;
}
const waitObs = new ResizeObserver(() => waitChart(list()));
function drawTable() {
  let L = list().filter(({ i }) => !F.q || (i.name + ' ' + i.short + ' ' + i.seen.map((s) => s[0]).join(' ')).toLowerCase().includes(F.q)); const total = L.length; if (!F.all) L = L.slice(0, 15);
  $('view').innerHTML = (F.t || F.st ? `<p class="note">Filter: ${esc([F.t, LABEL[F.st]].filter(Boolean).join(', '))}. <button class="text" data-clear>Show all ideas</button></p>` : '') + (L.length ? table(L) : '<p class="empty">No idea matches. Try another word.</p>') + (L.length < total ? `<p class="more"><button data-more>Show all ${total} ideas</button></p>` : '');
}
function draw() {
  const L = list(), x = $('titles').scrollLeft; waitObs.disconnect();
  drawTitles(); $('titles').scrollLeft = x;
  drawRows(); const old = L.filter((r) => r.y < A);
  $('waitBox').innerHTML = `<svg id="wait" role="group" aria-label="Chart of years waited by year on screen"></svg><p class="key">${ORDER.map(tag).join('')}${old.length ? `<span>Too old for this chart: ${old.map((r) => `${esc(r.i.short)} (${r.y}, ${wait(r)} years)`).join(', ')}.</span>` : ''}</p>`;
  waitChart(L); waitObs.observe($('wait')); drawTable();
}
$('view').addEventListener('click', (e) => { if ('more' in e.target.dataset) { F.all = true; drawTable(); } if ('clear' in e.target.dataset) { F.st = $('st').value = ''; pickTitle(''); } });
$('q').oninput = (e) => { F.q = e.target.value.trim().toLowerCase(); drawTable(); }; $('st').onchange = (e) => { F.st = e.target.value; draw(); }; $('sort').onchange = (e) => { F.sort = e.target.value; draw(); };
$('titles').onclick = (e) => { if (e.target.dataset.t !== undefined) pickTitle(e.target.dataset.t); };
function drawTitles() { const L = found(); $('titles').innerHTML = `<button data-t="" aria-pressed="${!F.t}">All titles</button>` + (L.map((t) => `<button data-t="${esc(t)}" aria-pressed="${F.t === t}">${esc(t)}</button>`).join('') || '<p role="status">No film or series with this name yet.</p>'); }
$('tq').oninput = () => { drawTitles(); $('titles').scrollLeft = 0; };
$('tq').onkeydown = (e) => { if (e.key !== 'Enter' || e.isComposing || !plain($('tq').value)) return; const t = found()[0]; if (t) { pickTitle(t); $('tq').blur(); } };

function pickTitle(t) {
  stop(); F.t = t; year = THIS; $('tq').value = ''; draw(); go(home());
  const box = $('titles'), on = box.querySelector('[aria-pressed=true]').getBoundingClientRect(), b = box.getBoundingClientRect();
  if (on.left < b.left || on.right > b.right) box.scrollLeft += on.left - b.left - (b.width - on.width) / 2;
}
const home = () => (F.t ? '#' + slug(F.t) : '#top');
// Each idea has its own address, /i/<id>/, so that the statistics can count it and Back closes it.
function go(path, push) { try { history[push ? 'pushState' : 'replaceState'](push ? { idea: true } : null, '', ROOT + path); } catch { /* previews without an address */ } }
const ideaAt = () => { const m = location.href.startsWith(ROOT) && /^i\/([\w-]+)(?:\/([\w-]+))?\/?(?:index\.html)?(?:[?#]|$)/.exec(location.href.slice(ROOT.length)); return m && by[m[1]] ? m[1] : ''; };
// The film in the address, such as i/ai-refuses-shutdown/terminator-2-judgment-day/. Without one: the first film.
const filmAt = (i) => Math.max(0, i.seen.findIndex((s) => location.href.slice(ROOT.length).split(/[?#]/)[0].split('/')[2] === slug(s[0])));
$('rows').addEventListener('click', (e) => { if (e.target.dataset.t) { pickTitle(e.target.dataset.t); $('board').scrollIntoView(); } });
$('map').addEventListener('click', (e) => { if ('map' in e.target.dataset) { stop(); share({ k: 'map' }); } });

/* bingo, a side game */
let n = 1, cells = deal(ideas, 1);
function drawCard() {
  const hit = linesHit(cells, THIS), win = new Set(hit.flat());
  $('grid').innerHTML = cells.map((i, k) => { const w = win.has(k) ? ' win' : ''; if (!i) return `<div class="here${w}"><b>${THIS}</b>You are here</div>`; const s = at(i).status, h = isHit(s); return `<button class="cell s-${s}${/\S{10}/.test(i.short) ? ' long' : ''}${h ? ' hit' : ''}${w}" data-id="${i.id}">${h ? `<span class="date">${yr(out(i))}</span>` : ''}${iconSVG(i.icon)}<em>${esc(i.short)}</em><small>${LABEL[s]}</small></button>`; }).join('');
  document.querySelectorAll('.letters i').forEach((c, k) => c.classList.toggle('win', hit.some((l) => l.every((x) => x % 5 === k))));
}
function setCard(k, push) { n = k; cells = deal(ideas, n); drawCard(); if (push) go(`#card-${n}`); }
$('deal').onclick = () => setCard(2 + Math.floor(Math.random() * 9998), true);

/* born */
let bornYear = Math.max(1940, Math.min(2020, +store.get('wf-born') || 1990)); $('by').value = bornYear;
function drawBornList() {
  const { was: w, still } = split(ideas, bornYear);
  $('bornList').innerHTML = w.map((i) => `<li><button data-id="${i.id}">${iconSVG(i.icon)}<b>${esc(i.name)}</b><span class="date">${yr(out(i))}</span></button></li>`).join('');
  const wait = still.filter((i) => at(i).status === 'idea').map((i) => low(i.short)).join(', ');
  $('bornStill').textContent = `The red date is the year each one left the screen.${wait ? ` Still waiting with you: ${wait}.` : ''}`;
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
$('file').onclose = () => { document.title = 'Was Fiction'; if (!ideaAt()) return; if (history.state?.idea) history.back(); else go(home()); };
addEventListener('popstate', () => { const id = ideaAt(); if (id) openFile(id, false, filmAt(by[id])); else if ($('file').open) document.querySelectorAll('dialog[open]').forEach((d) => d.close()); });
document.addEventListener('click', (e) => { const t = e.target.closest('[data-id],[data-share],[data-close]'); if (e.target.nodeName === 'DIALOG') return e.target.close(); if (!t) return; if ('close' in t.dataset) t.closest('dialog').close(); else if (t.dataset.share) share({ k: 'idea', i: by[t.dataset.share], f: +t.dataset.film }); else openFile(t.dataset.id, true, +t.dataset.film || undefined); });
document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('g.p')) { e.preventDefault(); openFile(e.target.dataset.id); } });

/* share */
let job = null, fmt = 'post', blob = null, saver = null, url = '';
const inClaude = !!window.claude?.use;
if (inClaude) window.claude.use('downloads').then((d) => { saver = d; $('sSave').hidden = !d; if (job && !d) note(); }).catch(() => {}); else $('sSave').hidden = false;
const note = (t = saver || !inClaude ? '' : 'Press and hold the image to save it.') => { $('sNote').textContent = t; };
const page = (j) => (!CFG.site ? '' : j.k === 'idea' ? `${CFG.site}/${ideaPath(j.i, j.f)}` : j.k === 'bingo' && n > 1 ? `${CFG.site}/#card-${n}` : (j.k === 'map' || j.k === 'time') && F.t ? `${CFG.site}/t/${slug(F.t)}/` : CFG.site);
function caption(j) {
  const u = page(j) ? '\n' + page(j) : '';
  if (j.k === 'idea') return ideaCaption(j.i, page(j), j.f);
  if (j.k === 'born') return `I was born in ${bornYear}. Still science fiction that year: ${split(ideas, bornYear).was.filter((i) => i.id !== 'autonomous-weapons').slice(0, 4).map((i) => low(i.short)).join(', ')}. What about your year?\n#WasFiction${u}`;
  if (j.k === 'map') { const B = bands(list(), year), x = [...B.widespread, ...B.somewhere].slice(0, 3).map((e) => `${e.t} (${low(e.ideas[0].short)})`).join(', '); return `How much of ${F.t} is already real?${x ? ` Out in the world: ${x}.` : ''} Which one is next?\n#WasFiction${u}`; }
  if (j.k === 'time') return `${F.t ? F.t + ': when' : 'When'} science fiction became real. ${year < THIS ? 'The state of things in ' + year : 'Every date has a source'}. What comes next?\n#WasFiction${u}`;
  const h = linesHit(cells, THIS).length; return `Sci-fi bingo, ${THIS}. Reality calls ${h ? (h > 1 ? `bingo, ${h} times` : 'bingo') : 'no bingo yet'}. Which square is next?\n#WasFiction${u}`;
}
async function render() {
  const j = job, f = fmt, [W, H] = SIZES[f], c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), site = CFG.site.replace(/^https?:\/\//, '');
  await Promise.all(['WF Wide', 'WF Narrow', 'WF Text', 'WF Text Bold'].map((x) => document.fonts.load(`20px "${x}"`)));
  if (j.k === 'idea') drawIdea(g, W, H, j.i, site, j.f); else if (j.k === 'born') drawBorn(g, W, H, ideas, bornYear, site); else if (j.k === 'map') drawMap(g, W, H, list(), { year, title: F.t, site }); else if (j.k === 'time') drawTimeline(g, W, H, list(), { year, title: F.t, pick: !F.t && !F.st, site }); else drawBingo(g, W, H, cells, n, THIS, site);
  const b = await new Promise((r) => c.toBlob(r, 'image/png')); if (j !== job || f !== fmt) return; blob = b; URL.revokeObjectURL(url); url = URL.createObjectURL(b); $('pv').src = url;
  document.querySelectorAll('#fmt button').forEach((x) => x.setAttribute('aria-pressed', x.dataset.f === fmt));
  let ok = false; try { ok = !inClaude && navigator.canShare?.({ files: [file()] }); } catch { /* not supported */ } $('sNative').hidden = !ok;
}
const file = () => new File([blob], `was-fiction-${job.k === 'idea' ? job.i.id + (job.f ? '-' + slug(job.i.seen[job.f][0]) : '') : job.k === 'born' ? 'born-' + bornYear : job.k === 'time' || job.k === 'map' ? (F.t ? slug(F.t) + '-' : '') + (job.k === 'map' ? 'how-real' : 'timeline-' + year) : 'card-' + n}-${fmt}.png`, { type: 'image/png' });
function nets() { const t = encodeURIComponent($('cap').value); $('nets').innerHTML = [['X', 'https://x.com/intent/post?text=' + t], ['Bluesky', 'https://bsky.app/intent/compose?text=' + t], ['WhatsApp', 'https://wa.me/?text=' + t], ['Threads', 'https://www.threads.net/intent/post?text=' + t], ...(CFG.site ? [['LinkedIn', 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(page(job))]] : [])].map(([a, b]) => `<a href="${esc(b)}" target="_blank" rel="noopener">Post on ${a}</a>`).join(''); }
// An idea with several films: one button for each film.
function films() { const S = job.k === 'idea' && job.i.seen.length > 1 ? job.i.seen : []; $('films').hidden = !S.length; const cut = (t) => (S.length > 3 ? t.replace(/^Black Mirror: /, '') : t); $('films').innerHTML = S.map((s, f) => `<button data-film="${f}" aria-pressed="${f === job.f}" title="${esc(s[0])}">${esc(cut(s[0]))}</button>`).join(''); }
$('films').onclick = (e) => { const f = e.target.dataset.film; if (!f || +f === job.f) return; job = { ...job, f: +f }; document.querySelectorAll('#films button').forEach((b) => b.setAttribute('aria-pressed', b === e.target)); $('cap').value = caption(job); nets(); note(); render(); };
function share(j) { job = j; films(); $('sTitle').textContent = { map: 'Share this picture', idea: 'Share these dates', born: 'Share your year', time: 'Share this timeline', bingo: 'Share this card' }[j.k]; $('cap').value = caption(j); nets(); note(); $('pv').removeAttribute('src'); if (!$('share').open) $('share').showModal(); render(); }
$('fmt').onclick = (e) => { if (e.target.dataset.f) { fmt = e.target.dataset.f; render(); } }; $('cap').oninput = nets;
$('shareTime').onclick = () => { stop(); share({ k: 'time' }); }; $('shareCard').onclick = () => share({ k: 'bingo' }); $('shareBorn').onclick = () => share({ k: 'born' });
$('sNative').onclick = () => navigator.share({ files: [file()], text: $('cap').value }).catch(() => {});
$('sSave').onclick = async () => { if (!blob) return; const f = file(); try { if (saver) await saver.save({ filename: f.name, data: blob }); else { const a = document.createElement('a'); a.href = url; a.download = f.name; a.click(); } note('Image saved.'); } catch { note('The image was not saved. Press and hold it to save it.'); } };
$('sCopy').onclick = () => navigator.clipboard.writeText($('cap').value).then(() => note('Caption copied.'), () => { $('cap').select(); note('Caption selected. Copy it from the box.'); });

/* start */
function route() { const p = ideaAt(); if (p) return openFile(p, false, filmAt(by[p])); const h = location.hash.slice(1), c = /^card-(\d{1,5})$/.exec(h); if (c) { setCard(Math.max(1, +c[1])); $('bingo').open = true; $('bingo').scrollIntoView(); } else if (by[h]) { go(`i/${h}/`); openFile(h, false); } else { const t = titles.find((x) => slug(x) === h); if (t && t !== F.t) pickTitle(t); } }
const last = ideas.flatMap((i) => i.log.map((l) => l[4] || '')).sort().at(-1);
$('asof').innerHTML = `Last source check: ${niceDate(last)}.${CFG.repo ? ` <a href="${esc(CFG.repo)}">Suggest a change on GitHub</a>` : ''}`;
const contact = CFG.mail ? [`mailto:${CFG.mail}`, CFG.mail] : CFG.repo ? [`${CFG.repo}/issues`, 'write to us on GitHub'] : null;
if (contact) $('ask').innerHTML = ` Questions about your data: <a href="${esc(contact[0])}">${esc(contact[1])}</a>.`;
draw(); drawCard(); drawBornList(); route(); addEventListener('hashchange', route); document.fonts.ready.then(() => waitChart(list()));
