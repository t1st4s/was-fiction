// Copies the site to dist/ and adds one page with a preview image per idea, so shared links show a card.
// Usage: node scripts/build.mjs [https://site-address]
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync } from 'node:fs';
import { createCanvas, GlobalFonts, Path2D } from '@napi-rs/canvas';
globalThis.Path2D = Path2D;
const { drawIdea, drawTimeline, drawMap, drawChanges, useCanvas, SIZES } = await import('../public/cards.js');
const { at, out, early, yr, isHit, born, root, slug, scene, ideaPath } = await import('../public/model.js');
const { CFG } = await import('../public/config.js');
for (const [f, n] of [['wf-wide', 'WF Wide'], ['wf-narrow', 'WF Narrow'], ['wf-text', 'WF Text'], ['wf-text-bold', 'WF Text Bold']]) GlobalFonts.registerFromPath(`public/fonts/${f}.woff2`, n);
useCanvas((w, h) => createCanvas(w, h));
const site = (process.argv[2] || CFG.site || '').replace(/\/$/, ''), show = site.replace(/^https?:\/\//, '');
const ideas = JSON.parse(readFileSync('public/data/ideas.json', 'utf8')), esc = (t) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const D = 'dist'; rmSync(D, { recursive: true, force: true }); cpSync('public', D, { recursive: true });
const png = (file, [w, h], draw) => { const c = createCanvas(w, h); draw(c.getContext('2d'), w, h); writeFileSync(file, c.toBuffer('image/png')); };
const og = (title, text, url, img) => `<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(text)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${img}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">`;
png(`${D}/card.png`, SIZES.link, (g, w, h) => drawTimeline(g, w, h, ideas.map((i) => ({ i, t: i.seen[0][0], y: born(i) })), { pick: true, site: show }));
const home = readFileSync('public/index.html', 'utf8');
writeFileSync(`${D}/index.html`, home.replace('<!--og-->', og('Was Fiction', 'The dates when ideas from sci-fi films and series became real.', site + '/', site + '/card.png')));
if (site) writeFileSync(`${D}/config.js`, readFileSync('public/config.js', 'utf8').replace(/site: '[^']*'/, `site: '${site}'`));
// Each film or episode of an idea has its own page and card. The first one has the address of the idea.
for (const i of ideas) for (const f of i.seen.keys()) {
  const path = ideaPath(i, f), dir = `${D}/${path.slice(0, -1)}`, { t: film, y, text } = scene(i, f), about = f ? `${film}, ${y}: ${text} Today: ${i.today}` : i.today, s = at(i), t = early(i) ? `${i.name}: reality was first, in ${yr(out(i))}` : isHit(s.status) ? `${i.name}: was fiction until ${yr(out(i))}` : s.status === 'possible' ? `${i.name}: possible since ${yr(s.date)}` : `${i.name}: still fiction`;
  mkdirSync(dir, { recursive: true });
  png(`${dir}/card.png`, SIZES.link, (g, w, h) => drawIdea(g, w, h, i, show, f));
  if (process.argv.includes('--posts')) for (const z of ['post', 'story']) png(`${dir}/${z}.png`, SIZES[z], (g, w, h) => drawIdea(g, w, h, i, show, f));
  // The full site at the address of the idea: app.js reads the address and opens the idea.
  writeFileSync(`${dir}/index.html`, home.replace('<meta charset="utf-8">', () => `<meta charset="utf-8"><base href="${f ? '../../../' : '../../'}">${f && site ? `<link rel="canonical" href="${site}/${ideaPath(i)}">` : ''}`).replace(/<title>.*?<\/title>/, () => `<title>${esc(t)}</title>`).replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${esc(about)}">`)
    .replace('<!--og-->', () => og(t, about, `${site}/${path}`, `${site}/${path}card.png`)).replace('<main id="top">', () => `<main id="top"><noscript><p>${esc(t)}. ${esc(about)}</p></noscript>`));
}
// The chart with one idea marked: a card for shared links, then the chart itself.
for (const i of ideas) {
  const dir = `${D}/c/${i.id}`, q = `${i.name}: from fiction to real life`, x = `Each status change of this idea, by year. ${i.today}`; mkdirSync(dir, { recursive: true });
  png(`${dir}/card.png`, SIZES.link, (g, w, h) => drawChanges(g, w, h, ideas, { pick: i.id, site: show }));
  writeFileSync(`${dir}/index.html`, `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(q)}</title>${site ? `<link rel="canonical" href="${site}/${ideaPath(i)}">` : ''}<meta name="description" content="${esc(x)}">${og(q, x, `${site}/c/${i.id}/`, `${site}/c/${i.id}/card.png`)}<meta http-equiv="refresh" content="0;url=../../#chart-${i.id}"></head><body><p><a href="../../#chart-${i.id}">${esc(q)}</a></p></body></html>`);
}
// One page per film or series with three ideas or more, with the "how much is real" picture.
const shows = JSON.parse(readFileSync('public/data/shows.json', 'utf8')), pages = [];
for (const t of new Set(ideas.flatMap((i) => i.seen.map((s) => root(s[0]))))) {
  const rows = ideas.flatMap((i) => i.seen.filter((s) => root(s[0]) === t).map(([n, y]) => ({ i, t: shows[t] ? n.slice(t.length + 2) : n, y }))).sort((a, b) => a.y - b.y || (shows[t] || []).findIndex((e) => e[0] === a.t) - (shows[t] || []).findIndex((e) => e[0] === b.t)); if (rows.length < 3) continue;
  const k = slug(t), dir = `${D}/t/${k}`, q = `How much of ${t} is already real?`, x = 'The dates, statuses and sources of each idea.'; mkdirSync(dir, { recursive: true }); pages.push(`t/${k}/`);
  png(`${dir}/card.png`, SIZES.link, (g, w, h) => drawMap(g, w, h, rows, { title: t, site: show }));
  writeFileSync(`${dir}/index.html`, `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(q)}</title><meta name="description" content="${x}">${og(q, x, `${site}/${`t/${k}/`}`, `${site}/t/${k}/card.png`)}<meta http-equiv="refresh" content="0;url=../../#${k}"></head><body><p><a href="../../#${k}">${esc(q)}</a></p></body></html>`);
}
writeFileSync(`${D}/.nojekyll`, ''); if (site) writeFileSync(`${D}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['', ...pages, ...ideas.map((i) => `i/${i.id}/`)].map((p) => `<url><loc>${site}/${p}</loc></url>`).join('')}</urlset>`);
console.log(`Built ${ideas.length} idea pages in ${D}/${site ? ' for ' + site : ' (no site address: previews need one)'}`);
