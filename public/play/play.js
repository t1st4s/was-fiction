import { CFG } from '../config.js';
import { iconSVG } from '../icons.js';
import { yr, niceDate, ideaPath } from '../model.js';
import { SIZES, drawGame } from '../cards.js';
import { ROUND, GAME, entries, askable, round, years, who, rank, periods, bar, UP, DOWN } from '../quiz.js';
const $ = (i) => document.getElementById(i), esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } } };
const ideas = await (await fetch('data/ideas.json')).json(), E = entries(ideas);
const LABEL = { possible: 'First successful test', somewhere: 'First real use', widespread: 'Anyone can get it' };
const ARROW = { up: '<svg viewBox="0 0 22 16" aria-hidden="true"><path d="M11 0l11 16H0z" fill="currentColor"/></svg>', down: '<svg viewBox="0 0 22 16" aria-hidden="true"><path d="M11 16L0 0h22z" fill="currentColor"/></svg>' };
// A challenge link ends with #r<round>-<score>: the same questions, and the score to beat.
const link = /^#r(\d{1,6})(?:-(\d{1,2}))?$/.exec(location.hash);
let n = 1, R = null, got = [], beat = null, busy = false;

/* the chart of this round: it grows with each answer */
function drawBars(fresh) {
  const el = $('bars'), W = el.clientWidth, H = el.clientHeight; if (W < 200 || H < 80) return; // no layout yet: the observer draws it later
  const side = 14, top = 6, low = 24, h = H - top - low, w = (W - side * 2) / ROUND, bw = Math.min(w * 0.62, 34), zero = top + UP * h / (UP + DOWN), big = H > 300;
  let o = `<rect class="zero" x="-2000" y="${zero - 2}" width="${big ? 2000 + W : 6000}" height="4"/>`;
  if (!got.length) o += `<text x="${side}" y="${zero - 12}" font-size="${big ? 17 : 15}">Episode first</text><text x="${side}" y="${zero + (big ? 28 : 24)}" font-size="${big ? 17 : 15}" style="fill:var(--down-t)">Real life first</text>`;
  for (let k = 0; k < ROUND; k++) {
    const x = side + k * w + (w - bw) / 2, c = x + bw / 2, g = got[k];
    if (!g) { if (k === got.length && R) o += `<rect class="b-now pulse" x="${x}" y="${zero - 7}" width="${bw}" height="14"/>`; continue; }
    const b = bar(g.e, h), last = fresh && k === got.length - 1, y = top + b.y + (g.e.gap > 0 ? -2 : g.e.gap < 0 ? 2 : 0), cls = g.e.gap === null ? 'b-fic' : g.e.gap > 0 ? 'b-up' : 'b-down';
    o += `<rect class="${cls}${last ? ' grow' : ''}" x="${x}" y="${y}" width="${bw}" height="${b.h}"/>`;
    if (g.e.gap) o += `<text class="${last ? 'pop' : ''}" x="${c}" y="${g.e.gap > 0 ? zero + (big ? 24 : 19) : zero - 9}" font-size="${big ? 17 : 14}" text-anchor="middle">${Math.abs(g.e.gap)}</text>`;
    o += `<path class="${last ? 'pop' : ''}" d="${g.ok ? `M${c - 7} ${H - 9}l5 6 9-12` : `M${c - 6} ${H - 15}l12 12m0-12l-12 12`}" fill="none" stroke="${g.ok ? '#FFD92E' : '#fff'}" stroke-width="3"/>`;
  }
  el.setAttribute('viewBox', `0 0 ${W} ${H}`); el.innerHTML = o;
}
const count = () => { $('count').textContent = R && got.length < ROUND ? `Question ${got.length + 1} of ${ROUND}` : ''; };
const up = () => { if (matchMedia('(max-width:899px)').matches) scrollTo({ top: 0 }); };

function start(k, to = null) {
  n = k; beat = to; got = []; R = round(ideas, n); $('whole').hidden = true; seen(); ask();
}
const old = () => store.get('wf-play') || {};
function seen() { const o = old(); store.set('wf-play', { ...o, seen: [...new Set([...(o.seen || []), ...R.ask.map((e) => e.i.id)])] }); }
// The next round: the shuffle with the fewest questions that this visitor had already.
function fresh() {
  let S = new Set(old().seen || []); if (askable(E).every((e) => S.has(e.i.id)) || askable(E).length - S.size < 3) { S = new Set(R ? R.ask.map((e) => e.i.id) : []); store.set('wf-play', { ...old(), seen: [...S] }); }
  let best = null; for (let t = 0; t < 60; t++) { const k = 2 + Math.floor(Math.random() * 99998), c = round(ideas, k).ask.filter((e) => S.has(e.i.id)).length; if (!best || c < best[1]) best = [k, c]; } return best[0];
}

function ask() {
  busy = false; count(); drawBars(); const k = got.length;
  if (k === ROUND) return end();
  if (k === ROUND - 1) {
    $('stage').innerHTML = `<h2 class="ask" tabindex="-1">Last one. Which of these is still pure fiction?</h2><div class="three-up">${R.last.map((e, j) => `<button data-last="${j}"><span>${iconSVG(e.i.icon)}</span><span>${esc(e.i.name)}<small>${esc(e.ep)}, ${e.y}</small></span></button>`).join('')}</div><div id="res" aria-live="polite"></div>`;
  } else {
    const e = R.ask[k];
    $('stage').innerHTML = `<article class="q in"><div class="pic">${iconSVG(e.i.icon)}</div><p class="ep">${esc(e.ep)}<br>Black Mirror, ${e.y}</p><h2 tabindex="-1">${esc(e.i.name)}</h2><p class="tx">${esc(e.text)}</p></article>
    <div id="res" aria-live="polite"><div class="res"><p class="ask">Which came first?</p><div class="two"><button data-a="film">${ARROW.up}The episode</button><button data-a="real" class="real">Real life${ARROW.down}</button></div></div></div>`;
  }
  up(); if (k) $('stage').querySelector('h2').focus({ preventScroll: true });
}
const source = (e) => (/^https:\/\//.test(e.hit?.[3] || '') ? ` <small><a href="${esc(e.hit[3])}" target="_blank" rel="noopener">${esc(new URL(e.hit[3]).hostname.replace(/^www\./, ''))}</a></small>` : '');
function when(e) {
  const a = [e.y, `<li><time>${e.y}</time><span><b>The episode</b>${esc(e.ep)}</span></li>`], b = [yr(e.hit[0]), `<li><time>${yr(e.hit[0])}</time><span><b>${LABEL[e.hit[1]]}${e.hit[0].length > 4 ? `, ${niceDate(e.hit[0])}` : ''}</b>${esc(e.hit[2])}${source(e)}</span></li>`];
  return `<ol class="when">${[a, b].sort((p, q) => p[0] - q[0]).map((x) => x[1]).join('')}</ol>`;
}
const mark = (ok) => `<span class="mark ${ok ? 'ok' : 'ko'}">${ok ? 'Right' : 'Wrong'}</span>`;
const next = () => `<button class="next" id="next">${got.length === ROUND ? 'See my score' : 'Next'}</button>`;
function answer(v) {
  if (busy || got.length >= ROUND - 1) return; busy = true;
  const e = R.ask[got.length], ok = (v === 'film') === e.gap > 0; got.push({ e, ok }); drawBars(true);
  $('res').innerHTML = `<div class="res"><div class="vd ${e.gap < 0 ? 'down' : ''}"><h3>${who(e)}<span class="by">${years(e.gap)} ${e.gap < 0 ? 'before the episode' : 'before real life'}</span></h3>${mark(ok)}</div>${when(e)}${next()}</div>`;
  $('next').focus({ preventScroll: true }); reveal();
}
function answerLast(j) {
  if (busy) return; busy = true; const e = R.last.find((x) => x.gap === null), ok = R.last[j] === e; got.push({ e, ok }); drawBars(true);
  document.querySelectorAll('[data-last]').forEach((b, k) => { const x = R.last[k]; b.disabled = true; if (x === e) b.dataset.state = 'yes'; else if (k === j) b.dataset.state = 'no'; if (x !== e) b.querySelector('small').textContent = `${x.hit[1] === 'possible' ? 'First successful test' : 'First real use'}: ${yr(x.hit[0])}`; });
  $('res').innerHTML = `<div class="res"><div class="vd"><h3>${esc(e.i.name)}<span class="by">Still fiction since ${esc(e.ep)}, ${e.y}</span></h3>${mark(ok)}</div><p>${esc(e.i.today)}</p>${next()}</div>`;
  $('next').focus({ preventScroll: true }); reveal();
}
// On a small phone the Next button can be under the edge of the screen.
function reveal() { const b = $('next').getBoundingClientRect(); if (b.bottom > innerHeight - 8) scrollBy({ top: b.bottom - innerHeight + 16, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }

/* the end: score, challenge, picture */
const score = () => got.filter((g) => g.ok).length, base = () => CFG.site || location.origin, address = () => `${base()}/play/#r${n}-${score()}`;
const text = () => `Black Mirror or real life: which came first? I got ${score()} of ${ROUND}.\n${got.map((g) => (g.ok ? '🟨' : '⬛')).join('')}\nSame questions for you:`;
function end() {
  const s = score(), o = old(), best = Math.max(s, o.best || 0); store.set('wf-play', { ...o, best });
  try { history.replaceState(null, '', location.pathname); } catch { /* preview */ }
  const versus = beat === null ? '' : `<p class="friend">${s > beat ? `You beat your friend, ${s} to ${beat}. Send it back.` : s === beat ? `${s} each. You need another round.` : `Your friend wins, ${beat} to ${s}. Take your revenge.`}</p>`;
  $('stage').innerHTML = `<div class="end"><p class="score" aria-label="${s} of ${ROUND}">${s}<span>of ${ROUND}</span></p><h2 tabindex="-1">${rank(s)}</h2>${versus}<div class="acts"><button class="go" id="dare">Challenge a friend</button><button id="save">Save my picture</button><button id="again">10 more questions</button></div>${o.best !== undefined && beat === null ? `<p class="best">Your best score: ${best} of ${ROUND}.</p>` : ''}</div>`;
  $('stage').querySelector('h2').focus({ preventScroll: true }); up(); drawWhole(); picture().catch(() => {});
}
let shot = null;
async function picture() {
  shot = null; const [W, H] = SIZES.post, c = document.createElement('canvas'); c.width = W; c.height = H; const mine = got;
  await Promise.all(['WF Wide', 'WF Narrow', 'WF Text', 'WF Text Bold'].map((x) => document.fonts.load(`20px "${x}"`)));
  drawGame(c.getContext('2d'), W, H, { got: mine, site: base().replace(/^https?:\/\//, '') });
  const b = await new Promise((r) => c.toBlob(r, 'image/png')); if (mine === got) shot = new File([b], `was-fiction-${score()}-of-${ROUND}.png`, { type: 'image/png' });
}
let tt = 0; const toast = (t) => { $('toast').textContent = t; clearTimeout(tt); tt = setTimeout(() => { $('toast').textContent = ''; }, 3200); };
async function dare() {
  const d = { text: text(), url: address() };
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share(d); return; } catch (x) { if (x.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(`${d.text} ${d.url}`); toast('Copied. Paste it to a friend.'); } catch { prompt('Copy this link:', d.url); }
}
async function save() {
  if (!shot) { try { await picture(); } catch { /* the message below */ } } if (!shot) return toast('The picture was not made. Try again.');
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [shot] })) { try { await navigator.share({ files: [shot] }); return; } catch (x) { if (x.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(shot); a.download = shot.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Picture saved.');
}

/* the whole series, after the round */
function drawWhole() {
  const P = periods(E), wide = innerWidth > 700, W = wide ? 1048 : 390, H = wide ? 520 : 330, side = wide ? 0 : 10, gap = wide ? 40 : 16, w = (W - side * 2 - gap * (P.length - 1)) / E.length, bw = w * 0.7, zero = UP * H / (UP + DOWN);
  let x = side, o = `<rect class="zero" x="-3000" y="${zero - 2}" width="9000" height="4"/>`;
  P.forEach((p) => { p.list.forEach((e) => { const b = bar(e, H), y = b.y + (e.gap > 0 ? -2 : e.gap === null ? 0 : e.gap < 0 ? 2 : 0); o += `<g data-e="${e.i.id}"><rect class="${e.gap === null ? 'b-fic' : e.gap < 0 ? 'b-down' : 'b-up'}" x="${x + (w - bw) / 2}" y="${e.gap === 0 ? zero - 7 : y}" width="${bw}" height="${b.h}"/><rect class="hit" x="${x}" y="0" width="${w}" height="${H}"/></g>`; x += w; }); x += gap; });
  $('whole').innerHTML = `<h2>Black Mirror is running out of future</h2><p class="lead">All ${E.length} ideas from the series. White: the episode was first. Red: real life was first. Dashed: still fiction.</p>
  <svg id="full" viewBox="0 0 ${W} ${H}" role="img" aria-label="Chart of all ideas. The list of answers below has the same data.">${o}</svg>
  <p id="pick" class="pick" aria-live="polite">Tap a bar to see its idea.</p>
  <div class="per">${P.map((p) => `<div>${p.from}–${p.to}<b>${p.n} of ${p.list.length}</b></div>`).join('')}</div><p>ideas had already worked in real life when the episode came out.</p>`;
  $('whole').hidden = false;
}
$('whole').addEventListener('click', (ev) => {
  const g = ev.target.closest('[data-e]'); if (!g) return; const e = E.find((x) => x.i.id === g.dataset.e); document.querySelectorAll('#full g').forEach((x) => x.classList.toggle('on', x === g));
  $('pick').innerHTML = `<b>${esc(e.i.name)}</b>${esc(e.ep)}, ${e.y}. ${e.hit ? `${LABEL[e.hit[1]]}: ${niceDate(e.hit[0])}.` : 'Still fiction.'} <a href="${ideaPath(e.i, e.f)}">See the dates and sources</a>`;
});

$('stage').addEventListener('click', (ev) => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.a) answer(b.dataset.a); else if (b.dataset.last) answerLast(+b.dataset.last); else if (b.id === 'next') ask(); else if (b.id === 'go') start(link ? Math.max(1, +link[1]) : old().best === undefined ? 1 : fresh(), link?.[2] ? Math.min(+link[2], ROUND) : null); else if (b.id === 'again') start(fresh()); else if (b.id === 'dare') dare(); else if (b.id === 'save') save();
});
// Keyboard: left arrow = the episode, right arrow = real life.
addEventListener('keydown', (e) => { if (e.altKey || e.ctrlKey || e.metaKey || !R || busy || got.length >= ROUND - 1) return; if (e.key === 'ArrowLeft') answer('film'); else if (e.key === 'ArrowRight') answer('real'); });
addEventListener('hashchange', () => { if (/^#r\d/.test(location.hash)) location.reload(); });
let rw = innerWidth; new ResizeObserver(() => { drawBars(); if (innerWidth !== rw && !$('whole').hidden) drawWhole(); rw = innerWidth; }).observe($('bars'));

if (link?.[2]) $('stage').insertAdjacentHTML('afterbegin', `<p class="friend">A friend got ${Math.min(+link[2], ROUND)} of ${ROUND} on these questions. Beat that.</p>`);
$('stage').insertAdjacentHTML('beforeend', `<button class="go" id="go">${link ? 'Take the challenge' : 'Start'}</button><p>${ROUND} questions, about one minute.</p>`);
document.title = `${GAME} | was fiction`; drawBars();
