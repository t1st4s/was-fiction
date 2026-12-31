// Copies the site to dist/ and adds one page with a preview image per idea, so shared links show a card.
// Usage: node scripts/build.mjs [https://site-address]
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync } from 'node:fs';
import { createCanvas, GlobalFonts, Path2D } from '@napi-rs/canvas';
globalThis.Path2D = Path2D;
const { drawIdea, drawTimeline, drawMap, drawChanges, drawGame, useCanvas, SIZES } = await import('../public/cards.js');
const { at, out, early, yr, isHit, born, root, slug, scene, ideaPath, low } = await import('../public/model.js');
const { CFG } = await import('../public/config.js'), { entries, GAME } = await import('../public/quiz.js');
const SEO = await import('./seo.mjs'), { PARTS, readIdeas, toJson } = await import('./data.mjs');
for (const [f, n] of [['wf-wide', 'WF Wide'], ['wf-narrow', 'WF Narrow'], ['wf-text', 'WF Text'], ['wf-text-bold', 'WF Text Bold']]) GlobalFonts.registerFromPath(`public/fonts/${f}.woff2`, n);
useCanvas((w, h) => createCanvas(w, h));
const site = (process.argv[2] || CFG.site || '').replace(/\/$/, ''), show = site.replace(/^https?:\/\//, '');
const ideas = readIdeas(), esc = (t) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const D = 'dist'; rmSync(D, { recursive: true, force: true }); cpSync('public', D, { recursive: true });
for (const f of PARTS) rmSync(`${D}/data/${f}`); writeFileSync(`${D}/data/ideas.json`, toJson(ideas));
const png = (file, [w, h], draw) => { const c = createCanvas(w, h); draw(c.getContext('2d'), w, h); writeFileSync(file, c.toBuffer('image/png')); };
const og = (title, text, url, img) => `<meta property="og:type" content="website"><meta property="og:site_name" content="was fiction"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(text)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${img}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(title)}"><meta name="twitter:card" content="summary_large_image">`;
png(`${D}/card.png`, SIZES.link, (g, w, h) => drawTimeline(g, w, h, ideas.map((i) => ({ i, t: i.seen[0][0], y: born(i) })), { pick: true, site: show }));
const shows = JSON.parse(readFileSync('public/data/shows.json', 'utf8'));
// Films and series with three ideas or more: each one gets a page, and every page links to them.
const titles = [...new Set(ideas.flatMap((i) => i.seen.map((s) => root(s[0]))))].filter((t) => ideas.reduce((n, i) => n + i.seen.filter((s) => root(s[0]) === t).length, 0) >= 3);
const home = readFileSync('public/index.html', 'utf8').replace('<!--links-->', () => SEO.linksHtml(ideas, titles.map((t) => [t, slug(t)])));
const HOME_H1 = /<h1>(.*?)<\/h1>/.exec(home)[1], h1 = (text, own) => (p) => p.replace(/<h1>.*?<\/h1>/, () => `<h1 data-home="${HOME_H1}" data-own="${esc(own)}">${esc(text)}</h1>`);
// Icons for search results and phones, from favicon.svg. The .ico file is a PNG in an icon container.
const icon = (n) => { const c = createCanvas(n, n), g = c.getContext('2d'); g.scale(n / 32, n / 32); g.fillStyle = '#D9182B'; g.fillRect(0, 0, 32, 32); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(new Path2D('M5 9l4 15 7-13 7 13 4-15')); return c.toBuffer('image/png'); };
writeFileSync(`${D}/apple-touch-icon.png`, icon(180));
{ const p = icon(48), b = Buffer.alloc(22); b.writeUInt16LE(1, 2); b.writeUInt16LE(1, 4); b[6] = b[7] = 48; b.writeUInt16LE(1, 10); b.writeUInt16LE(32, 12); b.writeUInt32LE(p.length, 14); b.writeUInt32LE(22, 18); writeFileSync(`${D}/favicon.ico`, Buffer.concat([b, p])); }
const social = [...home.matchAll(/<a href="(https:\/\/[^"]+)"[^>]*rel="noopener me"/g)].map((m) => m[1]), canon = (u) => (site ? `<link rel="canonical" href="${u}">` : '');
// Static text in #view: app.js replaces it with the live table, but crawlers that do not run JavaScript read it.
const view = (h) => (p) => p.replace('<div id="view"></div>', () => `<div id="view">${h}</div>`);
writeFileSync(`${D}/index.html`, view(SEO.indexHtml(ideas))(home).replace('<!--og-->', () => canon(site + '/') + og('was fiction: when science fiction became real', 'The dates when ideas from sci-fi films and series became real, with statuses and sources.', site + '/', site + '/card.png') + (site ? SEO.siteLd(site, ideas, social) : '')));
if (site) writeFileSync(`${D}/config.js`, readFileSync('public/config.js', 'utf8').replace(/site: '[^']*'/, `site: '${site}'`));
// Each film or episode of an idea has its own page and card. The first one has the address of the idea.
for (const i of ideas) for (const f of i.seen.keys()) {
  const path = ideaPath(i, f), dir = `${D}/${path.slice(0, -1)}`, { t: film, y, text } = scene(i, f), about = `${film}, ${y}: ${text} Today: ${i.today}`, s = at(i), t = early(i) ? `${i.name}: reality was first, in ${yr(out(i))}` : isHit(s.status) ? `${i.name}: was fiction until ${yr(out(i))}` : s.status === 'possible' ? `${i.name}: possible since ${yr(s.date)}` : `${i.name}: still fiction`;
  mkdirSync(dir, { recursive: true });
  png(`${dir}/card.png`, SIZES.link, (g, w, h) => drawIdea(g, w, h, i, show, f));
  if (process.argv.includes('--posts')) for (const z of ['post', 'story']) png(`${dir}/${z}.png`, SIZES[z], (g, w, h) => drawIdea(g, w, h, i, show, f));
  // The full site at the address of the idea: app.js reads the address and opens the idea.
  writeFileSync(`${dir}/index.html`, h1(t, '')(view(SEO.caseHtml(i, f) + SEO.indexHtml(ideas))(home)).replace('<meta charset="utf-8">', () => `<meta charset="utf-8"><base href="${f ? '../../../' : '../../'}">${canon(`${site}/${ideaPath(i)}`)}`).replace(/<title>.*?<\/title>/, () => `<title>${esc(t)} | was fiction</title>`).replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${esc(about)}">`)
    .replace('<!--og-->', () => og(t, about, `${site}/${path}`, `${site}/${path}card.png`) + (site && !f ? SEO.ideaLd(site, i, t, about, shows) : '')));
}
// The chart with one idea marked: a card for shared links, then the chart itself.
for (const i of ideas) {
  const dir = `${D}/c/${i.id}`, q = `${i.name}: from fiction to real life`, x = `Each status change of this idea, by year. ${i.today}`; mkdirSync(dir, { recursive: true });
  png(`${dir}/card.png`, SIZES.link, (g, w, h) => drawChanges(g, w, h, ideas, { pick: i.id, site: show }));
  writeFileSync(`${dir}/index.html`, `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(q)}</title>${site ? `<link rel="canonical" href="${site}/${ideaPath(i)}">` : ''}<meta name="description" content="${esc(x)}">${og(q, x, `${site}/c/${i.id}/`, `${site}/c/${i.id}/card.png`)}<meta http-equiv="refresh" content="0;url=../../#chart-${i.id}"></head><body><p><a href="../../#chart-${i.id}">${esc(q)}</a></p></body></html>`);
}
// One page per film or series with three ideas or more, with the "how much is real" picture.
const pages = [];
for (const t of titles) {
  const rows = ideas.flatMap((i) => i.seen.filter((s) => root(s[0]) === t).map(([n, y]) => ({ i, t: shows[t] ? n.slice(t.length + 2) : n, y }))).sort((a, b) => a.y - b.y || (shows[t] || []).findIndex((e) => e[0] === a.t) - (shows[t] || []).findIndex((e) => e[0] === b.t));
  const k = slug(t), name = SEO.full(t), dir = `${D}/t/${k}`, q = `How much of ${name} is already real?`, list = [...new Set(rows.map((r) => r.i))], real = list.filter((i) => isHit(at(i).status));
  const x = `${list.length} ideas from ${name}, and the dates when they became real. ${real.length ? `${real.length > 3 ? `Already in use: ${real.length} of them, such as` : 'Already in use:'} ${real.slice(0, 3).map((i) => low(i.short)).join(', ')}.` : 'None is in use yet.'} Each status has a date and a source.`;
  mkdirSync(dir, { recursive: true }); pages.push([t, k, list]);
  png(`${dir}/card.png`, SIZES.link, (g, w, h) => drawMap(g, w, h, rows, { title: t, site: show }));
  // The full site, filtered on this title: app.js reads the title from the address hash.
  writeFileSync(`${dir}/index.html`, h1(`The dates when ${name} became real`, t)(view(SEO.indexHtml(list, `Ideas from ${name}`) + SEO.indexHtml(ideas))(home)).replace('<meta charset="utf-8">', () => `<meta charset="utf-8"><base href="../../">${canon(`${site}/t/${k}/`)}<script>if(!location.hash)history.replaceState(null,'',location.pathname+'#${k}')</script>`)
    .replace(/<title>.*?<\/title>/, () => `<title>${esc(q)} | was fiction</title>`).replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${esc(x)}">`)
    .replace('<!--og-->', () => og(q, x, `${site}/t/${k}/`, `${site}/t/${k}/card.png`) + (site ? SEO.showLd(site, t, k, q, list, shows) : '')));
}
// The game page: a card for shared links, and the list of answers in plain HTML.
const E = entries(ideas), playText = 'A one-minute game: 10 ideas from the series, true dates, and the same questions for your friends.';
png(`${D}/play/card.png`, SIZES.link, (g, w, h) => drawGame(g, w, h, { all: E, site: show }));
writeFileSync(`${D}/play/index.html`, readFileSync('public/play/index.html', 'utf8').replace('<!--og-->', () => canon(`${site}/play/`) + og(GAME, playText, `${site}/play/`, `${site}/play/card.png`) + (site ? SEO.gameLd(site, GAME, playText) : '')).replace('<div id="answers"></div>', () => `<div id="answers">${SEO.answersHtml(E)}</div>`));
writeFileSync(`${D}/.nojekyll`, '');
if (site) {
  const last = (l) => l.map(SEO.changed).sort().pop();
  writeFileSync(`${D}/sitemap.xml`, SEO.sitemap(site, [['', last(ideas)], ['play/', last(E.map((e) => e.i))], ...pages.map(([, k, l]) => [`t/${k}/`, last(l)]), ...ideas.map((i) => [ideaPath(i), SEO.changed(i)])]));
  writeFileSync(`${D}/feed.xml`, SEO.feed(site, ideas));
  writeFileSync(`${D}/robots.txt`, SEO.robots(site));
  writeFileSync(`${D}/llms.txt`, SEO.llms(site, ideas, pages));
  writeFileSync(`${D}/llms-full.txt`, SEO.llmsFull(site, ideas));
}
console.log(`Built ${ideas.length} idea pages in ${D}/${site ? ' for ' + site : ' (no site address: previews need one)'}`);
