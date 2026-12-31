// Draws the share images. The same code runs in the browser and in scripts/build.mjs.
import { ICONS } from './icons.js';
import { bar, UP, DOWN, ROUND, GAME, rank, periods } from './quiz.js';
import { ORDER, LABEL, at, yr, born, out, early, isHit, stampWords, low, step, linesHit, scene, firstSeen } from './model.js';
export const C = { yellow: '#FFD92E', ink: '#15130C', paper: '#FFFFFF', red: '#D9182B', idea: '#FFFFFF', possible: '#ADA6FA', somewhere: '#6F62EE', widespread: '#2416B8' };
export const on = (s) => (isHit(s) ? '#FFFFFF' : C.ink);
const WIDE = '"WF Wide", "Arial Black", sans-serif', NARROW = '"WF Narrow", "Arial Narrow", sans-serif', TEXT = '"WF Text", Arial, sans-serif', BOLD = '"WF Text Bold", Arial, sans-serif';
let make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const useCanvas = (f) => { make = f; };
export const SIZES = { post: [1080, 1350], story: [1080, 1920], link: [1200, 630] };

function wrap(g, t, w) { const L = []; let l = ''; for (const x of t.split(' ')) { const n = l ? l + ' ' + x : x; if (g.measureText(n).width > w && l) { L.push(l); l = x; } else l = n; } L.push(l); return L; }
// Largest size that fits the box. Returns the height used.
function fit(g, t, x, y, w, h, font, max, min, lh, color, align = 'left') {
  let z = max, L;
  for (; z >= min; z -= 2) { g.font = `${z}px ${font}`; L = wrap(g, t, w); if (L.length * z * lh <= h && L.every((l) => g.measureText(l).width <= w)) break; }
  g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic';
  L.forEach((l, k) => g.fillText(l, align === 'center' ? x + w / 2 : x, y + z * 0.8 + k * z * lh));
  return L.length * z * lh;
}
function line(g, t, x, y, z, font, color, align = 'left') { g.font = `${z}px ${font}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillText(t, x, y); return g.measureText(t).width; }
// Text size for one line: z, or smaller when the line is wider than w.
function size(g, t, w, z, font) { g.font = `${z}px ${font}`; return Math.min(z, z * w / g.measureText(t).width); }
// White title in the middle of a black band: one line if it stays large, if not two.
function middle(g, t, x, y, w, h, max, min) {
  let L, z = size(g, t, w, max, WIDE); if (z >= max * 0.65) min = z; else z = max;
  for (; z >= min; z -= 1) { g.font = `${z}px ${WIDE}`; L = wrap(g, t, w); if (L.length * z * 1.1 <= h - 16 && L.every((l) => g.measureText(l).width <= w + 1)) break; }
  L.forEach((l, k) => line(g, l, x, y + h / 2 + (k - (L.length - 1) / 2) * z * 1.1 + z * 0.36, z, WIDE, '#FFFFFF'));
}
export function icon(g, n, x, y, z, color) {
  const [s, f] = ICONS[n]; g.save(); g.translate(x, y); g.scale(z / 48, z / 48);
  if (s) { g.strokeStyle = color; g.lineWidth = 3; g.lineJoin = g.lineCap = 'round'; g.stroke(new Path2D(s)); }
  if (f) { g.fillStyle = color; g.fill(new Path2D(f), 'evenodd'); }
  g.restore();
}
function box(g, x, y, w, h, fill, b = 6) { g.fillStyle = C.ink; g.fillRect(x, y, w, h); g.fillStyle = fill; g.fillRect(x + b, y + b, w - 2 * b, h - 2 * b); }
export function stamp(g, words, cx, cy, w, rot = -8) {
  const [a, b, tone] = words, h = w * 0.46, p = 40, c = make(Math.ceil(w + p * 2), Math.ceil(h + p * 2)), s = c.getContext('2d');
  const bg = tone === 'red' ? C.red : tone === 'ink' ? C.ink : C.paper, fg = tone === 'blank' ? C.ink : '#FFFFFF';
  s.translate(p, p); s.fillStyle = bg; s.fillRect(0, 0, w, h);
  s.strokeStyle = fg; s.lineWidth = w * 0.012; s.strokeRect(w * 0.03, w * 0.03, w * 0.94, h - w * 0.06);
  if (tone === 'blank') { s.lineWidth = w * 0.02; s.strokeRect(0, 0, w, h); }
  s.font = `100px ${WIDE}`; const za = Math.min(w * 0.13, 100 * w * 0.82 / s.measureText(a).width), zb = Math.min(w * 0.18, 100 * w * 0.82 / s.measureText(b).width);
  line(s, a, w / 2, h * 0.42, za, WIDE, fg, 'center'); line(s, b, w / 2, h * 0.80, zb, WIDE, fg, 'center');
  // Worn ink: small gaps in a fixed pattern.
  s.globalCompositeOperation = 'destination-out'; let q = 7;
  const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 420; k++) { s.globalAlpha = 0.25 + r() * 0.6; const e = r() < 0.5; s.beginPath(); s.arc(e ? r() * w : r() < 0.5 ? r() * w * 0.05 : w - r() * w * 0.05, e ? (r() < 0.5 ? r() * h * 0.08 : h - r() * h * 0.08) : r() * h, 0.6 + r() * w * 0.007, 0, 7); s.fill(); }
  g.save(); g.translate(cx, cy); g.rotate(rot * Math.PI / 180); g.drawImage(c, -w / 2 - p, -h / 2 - p); g.restore();
}
export function logo(g, x, y, z, color = C.ink, align = 'left') {
  g.font = `${z}px ${WIDE}`; const a = g.measureText('Was').width, b = g.measureText('Fiction').width, pad = z * 0.22, W = a + pad * 2 + z * 0.24 + b;
  if (align === 'right') x -= W;
  g.save(); g.translate(x + pad + a / 2, y - z * 0.36); g.rotate(-0.05); g.fillStyle = C.red; g.fillRect(-a / 2 - pad, -z * 0.6, a + pad * 2, z * 1.2); line(g, 'Was', 0, z * 0.36, z, WIDE, '#FFFFFF', 'center'); g.restore();
  line(g, 'Fiction', x + a + pad * 2 + z * 0.24, y, z, WIDE, color); return W;
}
function ladder(g, i, x, y, w, h) {
  const now = ORDER.indexOf(at(i).status), gap = 0, cw = (w - gap * 3) / 4;
  ORDER.forEach((s, k) => {
    const l = step(i, s), done = k <= now, X = x + k * (cw - 1.5);
    box(g, X, y, cw + 4, h, done ? C[s] : C.yellow, 5);
    const col = done ? on(s) : C.ink;
    g.globalAlpha = done ? 1 : 0.62;
    line(g, LABEL[s], X + cw / 2, y + h * 0.42, Math.min(h * 0.27, cw * 0.15), BOLD, col, 'center');
    line(g, l ? String(yr(l[0])) : done ? 'skipped' : 'not yet', X + cw / 2, y + h * 0.8, l ? h * 0.33 : h * 0.24, l ? WIDE : TEXT, col, 'center');
    g.globalAlpha = 1;
  });
}
export const NOW = Math.max(2026, new Date().getFullYear());
// Best-known ideas for the general image, where all of them would be too small to read.
const PICK = ['moon-trip', 'video-call', 'translator', 'chess', 'tablet', 'pocket-phone', 'robot-servant', 'flying-car', 'hologram', 'bionic-hand', 'passes-for-human', 'autonomous-weapons', 'deepfake', 'hoverboard', 'robotaxi', 'de-extinction', 'brain-plug', 'chosen-baby', 'face-recognition', 'griefbot', 'ai-lover', 'record-everything', 'time-travel', 'teleport'];
// Rows on the start page before the visitor asks for all of them.
export const TOP = [...PICK, 'record-everything', 'social-score', 'robot-dog', 'mind-upload', 'griefbot', 'jetpack', 'space-tourism', 'lightsaber', 'wrist-phone', 'video-call-filter', 'cloned-voice', 'lip-reading', 'digital-wardrobe', 'clone-pet', 'glasses-at-dinner', 'fired-by-video', 'swear-fine-machine', 'rain-to-the-minute', 'robot-boxing', 'dream-ads', 'pain-for-money', 'viewer-gifts', 'canned-fresh-air', 'insect-protein-bars'];
// War, violence and death: they stay out of the playful "born in" picture and caption.
export const GRIM = ['autonomous-weapons', 'hunter-drone', 'laser-defence', 'prisoner-soldiers', 'women-barred-work', 'pain-for-money', 'assisted-dying', 'filming-not-helping'];
// Rows are { i: idea, t: title to print, y: year on screen }.
export const span = (S) => { const e = S.i.log.filter((l) => l[1] !== 'note' && l[1] !== 'idea'), f = e.filter((l) => yr(l[0]) < S.y); return f.length ? e.map((l) => [l[0], l[1]]) : [[String(S.y), 'idea'], ...e.map((l) => [l[0], l[1]])]; };
export function drawTimeline(g, W, H, list, { year = NOW, title = '', pick = false, site = '' } = {}) {
  const land = W > H, tall = H > 1600, m = Math.round(Math.min(W, H) * 0.05), top = tall ? 210 : m, bot = tall ? H - 250 : H - m, w = W - m * 2, max = title ? 40 : land ? 9 : tall ? 20 : 17;
  g.fillStyle = C.yellow; g.fillRect(0, 0, W, H);
  const L = (pick ? PICK.map((k) => list.find((r) => r.i.id === k)).filter(Boolean) : list).filter((r) => r.y <= year);
  const R = (pick && land ? L.filter((r) => ['moon-trip', 'video-call', 'translator', 'flying-car', 'deepfake', 'hoverboard', 'robotaxi', 'brain-plug', 'ai-lover'].includes(r.i.id)) : L).slice(0, max); if (!title) R.sort((a, b) => a.y - b.y);
  const from = title ? Math.min(...R.map((r) => r.y), year) - 1 : 1960, gap = NOW - from > 40 ? 20 : NOW - from > 18 ? 10 : 5;
  const z = land ? 30 : 44; logo(g, m, top + z * 0.9, z); line(g, year < NOW ? `As of ${year}` : String(year), W - m, top + z * 0.9, z, WIDE, C.ink, 'right');
  let y = top + z * 1.5; y += fit(g, `${title ? title + ': when' : 'When'} sci-fi became real`, m, y, w, land ? 56 : title ? 150 : 76, WIDE, land ? 50 : 70, 30, 1.05, C.ink) + (land ? 10 : 20);
  const kh = land ? 28 : 44, kw = w / 4; ORDER.forEach((s, k) => { box(g, m + k * kw, y, kw + (k < 3 ? 3 : 0), kh, C[s], 3); line(g, { idea: 'On screen', possible: 'Possible', somewhere: 'In use', widespread: 'Widespread' }[s], m + (k + 0.5) * kw, y + kh * 0.68, kh * 0.52, BOLD, on(s), 'center'); }); y += kh + (land ? 10 : 18);
  const foot = site ? (land ? 30 : 50) : 0, ax = land ? 22 : 34, rh = Math.min((bot - foot - ax - y) / Math.max(R.length, 1), land ? 60 : 92), lw = w * (land ? 0.26 : 0.4), x0 = m + lw, tw = w - lw, X = (v) => x0 + Math.max(0, Math.min(1, (v - from) / (NOW + 1 - from))) * tw, end = year >= NOW ? NOW + 1 : year + 1, two = rh > 33;
  for (let v = Math.ceil(from / gap) * gap; v <= NOW; v += gap) { g.globalAlpha = 0.35; g.fillStyle = C.ink; g.fillRect(X(v) - 1, y, 2, rh * R.length); g.globalAlpha = 1; line(g, String(v), X(v), y + rh * R.length + ax * 0.8, ax * 0.7, NARROW, C.ink, v === from ? 'left' : 'center'); }
  R.forEach((r, k) => {
    const Y = y + k * rh, bh = rh * 0.72, by = Y + (rh - bh) / 2, S = span(r).filter((l) => yr(l[0]) <= year), tx = m + bh + 9, mw = lw - bh - 22;
    icon(g, r.i.icon, m, by, bh, C.ink); g.font = `100px ${NARROW}`; const fz = Math.min(rh * (two ? 0.44 : 0.52), 34, 100 * mw / g.measureText(r.i.short).width); const used = line(g, r.i.short, tx, Y + rh * (two ? 0.46 : 0.5) + (two ? 0 : fz * 0.35), fz, NARROW, C.ink);
    if (!two && title && r.t !== title) { const q = mw - used - 10; g.font = `100px ${TEXT}`; const f = Math.min(fz * 0.95, 100 * q / g.measureText(r.t).width); if (f > 8) line(g, r.t, tx + used + 10, Y + rh * 0.5 + fz * 0.35, f, TEXT, C.ink); }
    if (two) { const t = title ? r.t : `${r.t}, ${r.y}`; g.font = `100px ${TEXT}`; line(g, t, tx, Y + rh * 0.8, Math.min(rh * 0.3, 21, 100 * mw / g.measureText(t).width), TEXT, C.ink); }
    S.forEach((l, q) => { const a = Math.min(X(fr(l[0])), X(end) - 7), b = q + 1 < S.length ? X(fr(S[q + 1][0])) : X(end); if (b - a < 1) return; box(g, a, by, Math.max(b - a + (q + 1 < S.length ? 3 : 0), 7), bh, C[l[1]], 3); const t = String(yr(l[0])), f = Math.min(bh * 0.56, 26); g.font = `${f}px ${NARROW}`; if (g.measureText(t).width + 12 < b - a) line(g, t, a + 8, by + bh / 2 + f * 0.35, f, NARROW, on(l[1])); });
  });
  if (site) line(g, site, m, bot, land ? 22 : 32, BOLD, C.ink);
}
// Groups rows by status, then by film or episode: { widespread: [{ t, y, ideas }], ... }
export const BANDS = ['widespread', 'somewhere', 'possible', 'idea'], HEAD = { widespread: 'Everyday life', somewhere: 'In use somewhere', possible: 'Works in tests', idea: 'Still on screen' };
export function bands(rows, year = NOW) {
  const B = Object.fromEntries(BANDS.map((s) => [s, []]));
  for (const r of rows) { if (r.y > year) continue; const s = at(r.i, year).status || 'idea', o = B[s].find((x) => x.t === r.t); if (o) o.ideas.push(r.i); else B[s].push({ t: r.t, y: r.y, ideas: [r.i] }); }
  return B;
}
export function drawMap(g, W, H, rows, { year = NOW, title = '', site = '' } = {}) {
  const land = W > H, tall = H > 1600, m = Math.round(Math.min(W, H) * 0.05), top = tall ? 210 : m, bot = (tall ? H - 250 : H - m) - (site ? (land ? 30 : 50) : 0), w = W - m * 2, B = bands(rows, year), use = BANDS.filter((s) => B[s].length);
  g.fillStyle = C.yellow; g.fillRect(0, 0, W, H); const z = land ? 30 : 44; logo(g, m, top + z * 0.9, z); line(g, year < NOW ? `As of ${year}` : String(year), W - m, top + z * 0.9, z, WIDE, C.ink, 'right');
  let y = top + z * 1.5; y += fit(g, `How much of ${title} is already real?`, m, y, w, land ? 50 : 160, WIDE, land ? 44 : 72, 26, 1.05, C.ink) + (land ? 12 : 24);
  const cell = (e, x, Y, cw, ch, s) => {
    const q = Math.min(ch * 0.74, 64); icon(g, e.ideas[0].icon, x, Y + (ch - q) / 2, q, on(s)); const mw = cw - q - 18, a = Math.min(ch * 0.36, 32), b = Math.min(ch * 0.29, 25), t = e.ideas.map((i) => i.short).join(', ');
    g.font = `100px ${NARROW}`; line(g, e.t, x + q + 10, Y + ch * 0.46, Math.min(a, 100 * mw / g.measureText(e.t).width), NARROW, on(s)); g.font = `100px ${TEXT}`; line(g, t, x + q + 10, Y + ch * 0.8, Math.min(b, 100 * mw / g.measureText(t).width), TEXT, on(s));
  };
  if (land) {
    const cw = (w + 4 * (use.length - 1)) / use.length, n = Math.max(...use.map((s) => B[s].length)), hh = 40, ch = Math.min((bot - y - hh - 12) / n, 62);
    use.forEach((s, k) => { const x = m + k * (cw - 4); box(g, x, y, cw, bot - y, C[s], 4); fit(g, HEAD[s], x + 14, y + 12, cw - 28, 28, WIDE, 22, 12, 1, on(s)); B[s].forEach((e, j) => cell(e, x + 14, y + hh + 6 + j * ch, cw - 24, ch, s)); });
  } else {
    const lines = use.map((s) => Math.ceil(B[s].length / 2)), hh = 54, pad = 12, ch = Math.min((bot - y - use.length * (hh + pad)) / lines.reduce((a, b) => a + b, 0), tall ? 104 : 92);
    use.forEach((s, k) => { const h = hh + pad + lines[k] * ch; box(g, m, y, w, h + 5, C[s], 5); line(g, HEAD[s], m + 20, y + 42, 32, WIDE, on(s)); const half = (w - 40) / 2; B[s].forEach((e, j) => cell(e, m + 20 + (j % 2) * half, y + hh + Math.floor(j / 2) * ch, half - 8, ch, s)); y += h; });
  }
  if (site) line(g, site, m, tall ? H - 250 : H - m, land ? 22 : 32, BOLD, C.ink);
}
// One dot for each status, at the date that the idea got it. Dots of the same period stand on each other.
// Narrow charts group two or five years in one column. Dates before 1960 share the first column.
export function changes(ideas, W, min = 9) {
  const E = ideas.flatMap((i) => i.log.filter((l) => l[1] !== 'note').map((l) => ({ i, s: l[1], d: l[0], y: yr(l[0]) })));
  const first = Math.max(1960, Math.min(NOW - 12, ...E.map((e) => e.y))), old = E.some((e) => e.y < first) ? 3 : 0, cols = (b) => Math.ceil((NOW + 1 - first) / b);
  const bin = [1, 2, 5].find((b) => W / (cols(b) + old) >= min) || 5, n = cols(bin), from = NOW + 1 - n * bin, cw = W / (n + old), S = {};
  E.sort((a, b) => ORDER.indexOf(a.s) - ORDER.indexOf(b.s) || a.d.localeCompare(b.d)).forEach((e) => { const c = e.y < from ? -1 : Math.floor((e.y - from) / bin); e.x = c < 0 ? cw : (old + c + 0.5) * cw; e.k = S[c] = (S[c] || 0) + 1; });
  const gap = NOW - from > 40 ? (W < 500 ? 20 : 10) : NOW - from > 18 ? 5 : 2, ticks = []; for (let v = Math.ceil(from / gap) * gap; v <= NOW; v += gap) ticks.push([v, (old + Math.floor((v - from) / bin) + 0.5) * cw]);
  const max = Math.max(1, ...Object.values(S)), up = max > 10 ? 5 : max > 5 ? 2 : 1, counts = []; for (let v = up; v <= max; v += up) counts.push(v);
  return { dots: E, bin, cw, max, ticks, counts, old: !!old };
}
export const perBin = (b) => `Status changes ${b > 1 ? `per ${b} years` : 'per year'}`;
// The dots of one idea, from the first date to the last.
export const path = (dots, id) => dots.filter((e) => e.i.id === id).sort((a, b) => a.i.log.findIndex((l) => l[1] === a.s) - b.i.log.findIndex((l) => l[1] === b.s));
export function drawChanges(g, W, H, ideas, { pick = '', title = '', site = '' } = {}) {
  const land = W > H, tall = H > 1600, m = Math.round(Math.min(W, H) * 0.05), top = tall ? 210 : m, bot = tall ? H - 250 : H - m, w = W - m * 2, i = ideas.find((x) => x.id === pick);
  g.fillStyle = C.yellow; g.fillRect(0, 0, W, H); const z = land ? 30 : 44; logo(g, m, top + z * 0.9, z); if (site) line(g, site, W - m, top + z * 0.9, land ? 22 : 32, BOLD, C.ink, 'right');
  let y = top + z * 1.5; y += fit(g, i ? i.name : `${title ? title + ': every' : 'Every'} step from fiction to real life`, m, y, w, land ? 56 : 170, WIDE, land ? 48 : 78, 26, 1.05, C.ink) + (land ? 8 : 16);
  if (i) { const t = firstSeen(i), f = size(g, t, w, land ? 24 : 36, BOLD); line(g, t, m, y + f * 0.9, f, BOLD, C.ink); y += f * 1.5; }
  const kh = land ? (i ? 84 : 34) : i ? 132 : 56, end = bot - kh - (land ? 12 : 22);
  if (i) ladder(g, i, m, bot - kh, w, kh); else ORDER.forEach((s, k) => { const kw = w / 4; box(g, m + k * kw, bot - kh, kw + (k < 3 ? 4 : 0), kh, C[s], 4); line(g, LABEL[s], m + (k + 0.5) * kw, bot - kh * 0.32, kh * 0.5, BOLD, on(s), 'center'); });
  box(g, m, y, w, end - y, C.paper, 5);
  const f = land ? 20 : 28, l = m + f * 2.2, r = W - m - f, base = end - f * 2, D = changes(ideas, r - l, land ? 12 : 18), dy = (base - y - f * 2.6) / D.max, rad = Math.min(D.cw, dy) / 2 - 1.5, X = (e) => l + e.x, Y = (e) => base - (e.k - 0.5) * dy;
  line(g, perBin(D.bin), m + f * 0.8, y + f * 1.5, f, NARROW, C.ink);
  D.counts.forEach((v) => { const Q = base - (v - 0.5) * dy; g.fillStyle = '#DDD9CC'; g.fillRect(l, Q - 1, r - l, 2); line(g, String(v), l - f * 0.4, Q + f * 0.35, f, NARROW, C.ink, 'right'); });
  g.fillStyle = C.ink; g.fillRect(l, base, r - l, 4); let free = l; if (D.old) free += line(g, 'Earlier', l, base + f * 1.35, f, NARROW, C.ink) + f * 0.5;
  D.ticks.forEach(([v, x]) => { g.font = `${f}px ${NARROW}`; const q = g.measureText(String(v)).width / 2; if (l + x - q < free || l + x + q > W - m - 8) return; line(g, String(v), l + x, base + f * 1.35, f, NARROW, C.ink, 'center'); });
  const dot = (e, R) => { g.beginPath(); g.arc(X(e), Y(e), R, 0, 7); g.fillStyle = C[e.s]; g.fill(); g.strokeStyle = C.ink; g.lineWidth = Math.max(2, R * 0.2); g.stroke(); };
  const P = i ? path(D.dots, i.id) : []; g.globalAlpha = i ? 0.2 : 1; D.dots.forEach((e) => { if (!P.includes(e)) dot(e, rad); }); g.globalAlpha = 1;
  if (P.length) { g.beginPath(); P.forEach((e) => g.lineTo(X(e), Y(e))); g.strokeStyle = C.red; g.lineWidth = land ? 5 : 7; g.lineJoin = 'round'; g.stroke(); P.forEach((e) => dot(e, Math.max(rad * 1.35, land ? 10 : 14))); }
}
const fr = (d) => { const [a, b] = d.split('-'); return +a + (b ? (b - 1) / 12 : 0); };
// f is the film or episode to show: its place in "seen". The dates belong to the idea, so a later film also names the first one.
export function drawIdea(g, W, H, i, site = '', f = 0) {
  const s = at(i).status, { t, y: seenIn, text } = scene(i, f), film = `${t}, ${seenIn}`, first = f ? firstSeen(i) : '', m = Math.round(W * 0.055); g.fillStyle = C.yellow; g.fillRect(0, 0, W, H);
  if (W > H) {
    const b = H - m * 2, bh = b * 0.24; box(g, m, m, b * 0.86, b, C[s], 8); g.fillStyle = C.ink; g.fillRect(m, m, b * 0.86, bh);
    middle(g, film, m + 18, m, b * 0.86 - 36, bh, 44, 20); icon(g, i.icon, m + b * 0.22, m + bh + b * 0.02, b * 0.42, on(s));
    stamp(g, stampWords(i), m + b * 0.45, m + b * 0.83, b * 0.74);
    const x = m * 2 + b * 0.86, w = W - x - m; let y = m;
    y += fit(g, i.name, x, y, w, first ? 92 : 124, WIDE, 60, 30, 1.04, C.ink) + (first ? 10 : 16);
    line(g, 'On screen', x, y + 22, 24, BOLD, C.ink); y += 32; y += fit(g, text, x, y, w, 66, TEXT, 26, 18, 1.22, C.ink) + 12;
    line(g, 'Today', x, y + 22, 24, BOLD, C.ink); y += 32; fit(g, i.today, x, y, w, H - m - (first ? 182 : 152) - y, TEXT, 26, 17, 1.22, C.ink);
    if (first) line(g, first, x, H - m - 153, size(g, first, w, 20, BOLD), BOLD, C.ink);
    ladder(g, i, x, H - m - 142, w, 84); const lw = logo(g, x, H - m - 8, 32); if (site) line(g, site, W - m, H - m - 8, size(g, site, w - lw - 20, 24, BOLD), BOLD, C.ink, 'right');
    return;
  }
  const top = H > 1600 ? 210 : m, bot = H - (H > 1600 ? 250 : m), w = W - m * 2; let y = top;
  logo(g, m, y + 46, 50); line(g, `Case ${String(i.case).padStart(3, '0')}`, W - m, y + 46, 40, NARROW, C.ink, 'right'); y += 84;
  const band = 108, ph = (bot - top) * 0.25; g.fillStyle = C.ink; g.fillRect(m, y, w, band); middle(g, film, m + 24, y, w - 48, band, 52, 26); y += band - 9; box(g, m, y, w, ph, C[s], 9);
  icon(g, i.icon, m + w * 0.07, y + ph * 0.13, ph * 0.74, on(s)); stamp(g, stampWords(i), m + w * 0.72, y + ph * 0.56, w * 0.5); y += ph + 34;
  const lad = 132, end = bot - lad - (site ? 52 : 0) - (first ? 62 : 26);
  y += fit(g, i.name, m, y, w, (end - y) * 0.36, WIDE, 92, 48, 1.03, C.ink) + 26;
  const each = (end - y) / 2, tz = H > 1600 ? 46 : 42;
  for (const [a, b] of [['On screen', text], ['Today', i.today]]) { line(g, a, m, y + 32, 34, BOLD, C.ink); fit(g, b, m, y + 46, w, each - 56, TEXT, tz, 26, 1.22, C.ink); y += each; }
  if (first) line(g, first, m, bot - lad - (site ? 52 : 0) - 16, size(g, first, w, 28, BOLD), BOLD, C.ink);
  ladder(g, i, m, bot - lad - (site ? 52 : 0), w, lad); if (site) line(g, site, m, bot - 4, 34, BOLD, C.ink);
}
export function drawBingo(g, W, H, cells, n, year, site = '') {
  g.fillStyle = C.yellow; g.fillRect(0, 0, W, H); const land = W > H, m = Math.round(Math.min(W, H) * 0.05), tall = H > 1600;
  const S = land ? H - m * 2 : W - m * 2, head = land ? S * 0.1 : S * 0.13, cw = land ? (S - head) / 5 : S / 5, cwX = land ? cw * 1.12 : cw;
  const x0 = land ? W - m - cwX * 5 : m, y0 = land ? m : (tall ? 420 : H - m - (site ? 50 : 10) - head - cw * 5);
  g.fillStyle = C.ink; g.fillRect(x0 - 5, y0 - 5, cwX * 5 + 10, head + cw * 5 + 10);
  g.fillStyle = C.paper; g.fillRect(x0, y0, cwX * 5, head - 3);
  const hit = linesHit(cells, year), win = new Set(hit.flat()), frame = (x, y) => { g.strokeStyle = C.red; g.lineWidth = cw * 0.045; const q = 2.5 + g.lineWidth / 2; g.strokeRect(x + q, y + q, cwX - 2 * q, cw - 2 * q); };
  [...'BINGO'].forEach((c, k) => line(g, c, x0 + cwX * (k + 0.5), y0 + head * 0.79, head * 0.78, WIDE, hit.some((l) => l.every((v) => v % 5 === k)) ? C.red : C.ink, 'center'));
  cells.forEach((i, k) => {
    const x = x0 + (k % 5) * cwX, y = y0 + head + Math.floor(k / 5) * cw, b = 2.5;
    if (!i) { g.fillStyle = C.yellow; g.fillRect(x + b, y + b, cwX - 2 * b, cw - 2 * b); line(g, String(year), x + cwX / 2, y + cw * 0.55, cw * 0.29, WIDE, C.ink, 'center'); line(g, 'You are here', x + cwX / 2, y + cw * 0.78, cw * 0.13, NARROW, C.ink, 'center'); if (win.has(k)) frame(x, y); return; }
    const s = at(i, year).status, blank = s === null; g.fillStyle = blank ? '#F1F0EA' : C[s]; g.fillRect(x + b, y + b, cwX - 2 * b, cw - 2 * b);
    const col = blank ? '#8E8B80' : on(s); const h = isHit(s), z = cw * (h ? 0.32 : 0.42); icon(g, i.icon, x + cwX / 2 - z / 2, y + cw * (h ? 0.215 : 0.09), z, col);
    fit(g, i.short, x + 6, y + cw * 0.555, cwX - 12, cw * 0.27, NARROW, Math.round(cw * 0.145), 9, 1.02, col, 'center');
    line(g, blank ? 'Not written yet' : LABEL[s], x + cwX / 2, y + cw * 0.93, cw * 0.105, TEXT, col, 'center');
    if (win.has(k)) frame(x, y);
    if (h) { g.save(); g.translate(x + cwX * 0.5, y + cw * 0.125); g.rotate(-0.08); g.fillStyle = C.red; g.fillRect(-cw * 0.2, -cw * 0.08, cw * 0.4, cw * 0.16); line(g, String(yr(out(i))), 0, cw * 0.05, cw * 0.135, WIDE, '#FFFFFF', 'center'); g.restore(); }
  });
  const t = hit.length ? (hit.length > 1 ? `Bingo, ${hit.length} times.` : 'Bingo.') : 'No bingo yet.';
  if (land) { const w = x0 - m * 2; logo(g, m, m + 44, 40); fit(g, `Reality calls ${t.toLowerCase()}`, m, m + 100, w, 260, WIDE, 60, 30, 1.05, C.ink); fit(g, 'A red date marks each idea that left the screen.', m, H - m - 150, w, 120, TEXT, 27, 18, 1.3, C.ink); if (site) line(g, site, m, H - m, 24, BOLD, C.ink); }
  else { const y = tall ? 230 : m; logo(g, m, y + 44, 48); line(g, `Card ${n}`, W - m, y + 44, 40, NARROW, C.ink, 'right'); fit(g, `Reality calls ${t.toLowerCase()}`, m, y + 76, W - m * 2, y0 - y - 100, WIDE, 70, 34, 1.05, C.ink); if (site) line(g, site, m, tall ? y0 + head + cw * 5 + 70 : H - m + 6, 34, BOLD, C.ink); }
}
export function split(ideas, y) {
  const was = [], still = [], before = [];
  for (const i of ideas) { const o = out(i); if (born(i) > y && !(o && yr(o) > y)) continue; if (o && yr(o) <= y) before.push(i); else if (o) was.push(i); else still.push(i); }
  was.sort((a, b) => yr(out(b)) - yr(out(a))); return { was, still, before };
}
export function drawBorn(g, W, H, ideas, y0, site = '') {
  g.fillStyle = C.widespread; g.fillRect(0, 0, W, H); const land = W > H, m = Math.round(Math.min(W, H) * 0.06), { was, still } = split(ideas.filter((i) => !GRIM.includes(i.id)), y0), tall = H > 1600;
  const top = tall ? 220 : m, bot = tall ? H - 260 : H - m; logo(g, m, top + 44, land ? 38 : 48, '#FFFFFF');
  if (land) {
    line(g, 'Born in', m, top + 160, 54, WIDE, '#FFFFFF'); line(g, String(y0), m, top + 300, 150, WIDE, C.yellow); fit(g, 'All of this was still fiction that year.', m, top + 340, W * 0.36, 130, TEXT, 34, 22, 1.25, '#FFFFFF');
    const L = was.slice(0, 7), h = (bot - top) / 7; L.forEach((i, k) => row(g, i, W * 0.46, top + k * h, W * 0.54 - m, h - 8)); if (site) line(g, site, m, bot, 24, BOLD, '#FFFFFF'); return;
  }
  line(g, 'Born in', m, top + 160, 64, WIDE, '#FFFFFF'); line(g, String(y0), m, top + 350, 216, WIDE, C.yellow);
  line(g, 'All of this was still fiction that year.', m, top + 420, 40, BOLD, '#FFFFFF');
  const L = was.slice(0, 7), y = top + 452, hs = 128, h = Math.min(tall ? 122 : 100, (bot - hs - y) / Math.max(L.length, 1)); L.forEach((i, k) => row(g, i, m, y + k * h, W - m * 2, h - 9));
  const w = still.filter((i) => ['time-travel', 'teleport', 'mind-upload', 'hoverboard', 'invisibility'].includes(i.id)).slice(0, 3).map((i) => low(i.short)).join(', ');
  if (w) fit(g, `Still waiting: ${w}.`, m, bot - hs + 24, W - m * 2, 60, TEXT, 36, 24, 1.2, '#FFFFFF'); if (site) line(g, site, m, bot, 32, BOLD, '#FFFFFF');
}
function row(g, i, x, y, w, h) {
  const s = at(i).status; g.fillStyle = C.yellow; g.fillRect(x, y, w, h); icon(g, i.icon, x + h * 0.18, y + h * 0.14, h * 0.72, C.ink);
  fit(g, i.name, x + h * 1.15, y + h * 0.28, w - h * 1.15 - h * 1.95, h * 0.6, WIDE, Math.round(h * 0.4), 16, 1, C.ink);
  g.fillStyle = C.red; g.fillRect(x + w - h * 1.75, y + h * 0.14, h * 1.6, h * 0.72); line(g, String(yr(out(i))), x + w - h * 0.95, y + h * 0.66, h * 0.46, WIDE, '#FFFFFF', 'center');
}
// The game: the score of one round, or the invitation to play when there is no score yet.
export function drawGame(g, W, H, { got = null, all = [], site = '' } = {}) {
  const land = W > H, tall = H > 1600, m = Math.round(Math.min(W, H) * 0.055), foot = land ? 84 : 118, bot = H - (tall ? 250 : 0) - foot, down = '#FF3346', w = W - m * 2; let y = tall ? 210 : m;
  g.fillStyle = C.ink; g.fillRect(0, 0, W, H);
  const zl = land ? 32 : 48; logo(g, m, y + zl * 0.95, zl, '#FFFFFF'); y += zl * (land ? 1.75 : 2);
  const s = got ? got.filter((x) => x.ok).length : 0;
  if (got) {
    y += fit(g, GAME, m, y, w, 150, WIDE, 56, 30, 1.06, '#FFFFFF') + 18; const z = 270, sw = line(g, String(s), m - 8, y + z * 0.8, z, WIDE, C.yellow); line(g, `of ${ROUND}`, m + sw + 14, y + z * 0.8, 78, WIDE, '#FFFFFF'); y += z * 0.93;
    y += fit(g, rank(s), m, y, w, 80, WIDE, 56, 30, 1.06, '#FFFFFF') + 26;
  } else y += fit(g, GAME, m, y, w, 160, WIDE, 66, 34, 1.04, '#FFFFFF') + 22;
  // The bars: white up = the episode was first, red down = real life was first, dashed = still fiction.
  const marks = got ? 50 : 14, h = bot - marks - y, P = got ? [got.map((x) => x.e)] : periods(all).map((p) => p.list), N = got ? ROUND : P.flat().length, gap = got ? 0 : 34, cw = (w - gap * (P.length - 1)) / N, bw = cw * 0.68, zero = y + UP * h / (UP + DOWN); let x = m;
  P.forEach((L) => { L.forEach((e, k) => {
    const b = bar(e, h, 7), X = x + (cw - bw) / 2;
    if (e.gap === null) { g.save(); g.strokeStyle = '#FFFFFF'; g.lineWidth = got ? 4 : 3; g.setLineDash([10, 8]); g.strokeRect(X + 2, y + 2, bw - 4, zero - y - 8); g.restore(); } else if (e.gap === 0) { g.fillStyle = '#FFFFFF'; g.fillRect(X, zero - 10, bw, 7); } else { g.fillStyle = e.gap > 0 ? '#FFFFFF' : down; g.fillRect(X, y + b.y + (e.gap > 0 ? -3 : 3), bw, b.h); }
    if (got) { const ok = got[k].ok, c = X + bw / 2, Y = bot - 30; g.strokeStyle = ok ? C.yellow : '#FFFFFF'; g.lineWidth = 6; g.lineJoin = g.lineCap = 'round'; g.stroke(new Path2D(ok ? `M${c - 13} ${Y}l9 11 17-22` : `M${c - 10} ${Y - 10}l20 20m0-20l-20 20`)); }
    x += cw;
  }); x += gap; });
  g.fillStyle = C.yellow; g.fillRect(0, zero - 3, W, 6);
  g.fillRect(0, bot, W, foot); const t = got ? (s === ROUND ? 'Can you do the same?' : 'Can you beat me?') : 'Play: 10 questions, one minute', z = land ? 34 : 44; line(g, t, m, bot + foot * 0.5 + z * 0.36, z, WIDE, C.ink);
  if (site) { const u = `${site}/play`; g.font = `${z}px ${WIDE}`; const room = w - g.measureText(t).width - 24; line(g, u, W - m, bot + foot * 0.5 + z * 0.3, size(g, u, room, z * 0.8, BOLD), BOLD, C.ink, 'right'); }
}
