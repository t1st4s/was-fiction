// Text that search engines and AI assistants can read without running JavaScript:
// the case file and the list of ideas inside each page, structured data, robots.txt, sitemap.xml and llms.txt.
import { ORDER, LABEL, MEANING, at, yr, niceDate, early, out, isHit, scene, ideaPath, root, slug, SERIES } from '../public/model.js';

export const esc = (t) => String(t).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const host = (u) => new URL(u).hostname.replace(/^www\./, '');
// Last date that something changed or was checked in the log of an idea.
export const changed = (i) => i.log.flatMap((l) => [l[0], l[4] || '']).filter((d) => d.length === 10).sort().pop() || i.log.at(-1)[0];
// One sentence with the result, as on the stamp.
export const verdict = (i) => { const s = at(i); return early(i) ? `Reality was first, in ${yr(out(i))}.` : isHit(s.status) ? `Was fiction until ${yr(out(i))}.` : s.status === 'possible' ? `Possible since ${yr(s.date)}, not in use yet.` : 'Still fiction.'; };
const statusLine = (i) => { const s = at(i); return `${LABEL[s.status]} since ${niceDate(s.date)}`; };

// The case file of an idea, the same facts as the window that app.js opens.
export function caseHtml(i, f = 0) {
  const sc = scene(i, f);
  return `<article class="static"><h2>${esc(i.name)}</h2><p><b>${esc(statusLine(i))}.</b> ${esc(verdict(i))}</p>
<p>On screen in ${i.seen.map((x) => `${esc(x[0])} (${x[1]})`).join(', ')}.</p>
<dl><dt>On screen${i.seen.length > 1 ? `: ${esc(sc.t)}, ${sc.y}` : ''}</dt><dd>${esc(sc.text)}</dd><dt>Today</dt><dd>${esc(i.today)}</dd><dt>Still missing</dt><dd>${esc(i.gap)}</dd>${i.next ? `<dt>Next change to watch</dt><dd>${esc(i.next)}</dd>` : ''}</dl>
<h3>Dated history</h3><ol>${i.log.map(([d, s, t, u, c]) => `<li><time datetime="${d}">${niceDate(d)}</time> ${s === 'note' ? 'Update' : LABEL[s]}: ${esc(t)}${u ? ` Source: <a href="${esc(u)}" rel="noopener">${esc(host(u))}</a>${c ? `, checked ${niceDate(c)}` : ', not checked yet'}.` : ''}</li>`).join('')}</ol></article>`;
}

// A plain table of ideas with links to their pages.
export function indexHtml(ideas, title = 'All ideas') {
  return `<h2>${esc(title)}</h2><table><thead><tr><th>Idea</th><th class="num">On screen</th><th>Status</th><th class="num">Since</th></tr></thead><tbody>${ideas.map((i) => { const s = at(i); return `<tr><td><a href="${ideaPath(i)}">${esc(i.name)}</a><small>${esc(i.seen.map((x) => x[0]).join(', '))}</small></td><td class="num">${i.seen[0][1]}</td><td>${LABEL[s.status]}</td><td class="num">${yr(s.date)}</td></tr>`; }).join('')}</tbody></table>`;
}

// Structured data (schema.org) for each kind of page.
const work = (t, y, shows) => { const r = root(t), ep = (shows[r] || SERIES.includes(r)) && t.startsWith(r + ': '); return ep ? { '@type': 'TVEpisode', name: t.slice(r.length + 2), datePublished: String(y), partOfSeries: { '@type': 'TVSeries', name: r } } : { '@type': shows[t] || SERIES.includes(t) ? 'TVSeries' : 'Movie', name: t, datePublished: String(y) }; };
export function siteLd(site, ideas, social) {
  const last = ideas.map(changed).sort().pop();
  return ld({ '@context': 'https://schema.org', '@graph': [
    { '@type': 'Organization', '@id': `${site}/#org`, name: 'was fiction', url: `${site}/`, sameAs: social },
    { '@type': 'WebSite', '@id': `${site}/#site`, name: 'was fiction', url: `${site}/`, inLanguage: 'en', publisher: { '@id': `${site}/#org` }, description: 'The dates when ideas from science fiction films and series became real, with statuses and sources.' },
    { '@type': 'Dataset', name: 'Sci-fi ideas that became real: dates, statuses and sources', description: `${ideas.length} ideas from science fiction films and series, such as robotaxis, deepfakes and video calls. For each idea: the year it first appeared on screen, the date it became possible, the date real people used it and the date it became widespread, with a source for each date.`, url: `${site}/`, creator: { '@id': `${site}/#org` }, dateModified: last, isAccessibleForFree: true, keywords: ['science fiction', 'technology', 'Black Mirror', 'futurism', 'timeline'], variableMeasured: ORDER.map((s) => `${LABEL[s]}: ${MEANING[s]}`), distribution: { '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: `${site}/data/ideas.json` } },
  ] });
}
export function ideaLd(site, i, t, about, shows) {
  const url = `${site}/${ideaPath(i)}`;
  return ld({ '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', '@id': url, url, name: t, description: about, inLanguage: 'en', isPartOf: { '@id': `${site}/#site` }, dateModified: changed(i), primaryImageOfPage: { '@type': 'ImageObject', url: `${url}card.png`, width: 1200, height: 630 }, about: { '@type': 'Thing', name: i.name, description: i.today }, mentions: i.seen.map(([n, y]) => work(n, y, shows)), breadcrumb: { '@id': `${url}#crumbs` } },
    { '@type': 'BreadcrumbList', '@id': `${url}#crumbs`, itemListElement: [{ '@type': 'ListItem', position: 1, name: 'was fiction', item: `${site}/` }, { '@type': 'ListItem', position: 2, name: i.name, item: url }] },
  ] });
}
export function showLd(site, t, k, q, list, shows) {
  const url = `${site}/t/${k}/`;
  return ld({ '@context': 'https://schema.org', '@type': 'CollectionPage', '@id': url, url, name: q, inLanguage: 'en', isPartOf: { '@id': `${site}/#site` }, about: { ...work(t, 0, shows), datePublished: undefined, name: full(t) }, dateModified: list.map(changed).sort().pop(), hasPart: list.map((i) => ({ '@type': 'WebPage', name: i.name, url: `${site}/${ideaPath(i)}` })) });
}

// The game: its answers as a table, and its structured data.
export function answersHtml(E) {
  return `<table><thead><tr><th>Idea</th><th class="num">Episode</th><th class="num">Real life</th><th>First</th></tr></thead><tbody>${E.map((e) => `<tr><td><a href="${ideaPath(e.i, e.f)}">${esc(e.i.name)}</a><small>${esc(e.ep)}</small></td><td class="num">${e.y}</td><td class="num">${e.hit ? yr(e.hit[0]) : 'Not yet'}</td><td>${e.gap === null ? 'Still fiction' : e.gap > 0 ? 'Episode' : e.gap < 0 ? 'Real life' : 'Same year'}</td></tr>`).join('')}</tbody></table>`;
}
export const gameLd = (site, name, description) => ld({ '@context': 'https://schema.org', '@type': 'Quiz', '@id': `${site}/play/`, url: `${site}/play/`, name, description, inLanguage: 'en', isAccessibleForFree: true, isPartOf: { '@id': `${site}/#site` }, about: { '@type': 'TVSeries', name: 'Black Mirror' }, image: `${site}/play/card.png` });

export const robots = (site) => `# was fiction welcomes search engines and AI assistants.\nUser-agent: *\nContent-Signal: search=yes, ai-input=yes, ai-train=yes\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`;

export const sitemap = (site, rows) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.map(([p, d]) => `<url><loc>${site}/${p}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`;

// llms.txt (https://llmstxt.org): a short Markdown guide for AI assistants, and llms-full.txt with every dated entry.
const head = (site, ideas) => `# was fiction\n\n> ${ideas.length} ideas from science fiction films and series (Black Mirror, Terminator, Back to the Future, Her and more), with the dates when they became real. Each idea has a status, and each status change has a date and a source.\n\nStatuses, from low to high:\n\n${ORDER.map((s) => `- ${LABEL[s]}: ${MEANING[s]}`).join('\n')}\n\nRules: a case in doubt keeps the lower status. A demo is not a product, and an announcement is not proof of use. A date is when the thing happened. A person approves each change.\n\nSite: ${site}/\n`;
export function llms(site, ideas, showPages) {
  return `${head(site, ideas)}\n## Data\n\n- [All ideas, statuses and sources as JSON](${site}/data/ideas.json)\n- [Full text of every idea and dated entry](${site}/llms-full.txt)\n\n## Game\n\n- [Which came first: Black Mirror or real life?](${site}/play/): 10 questions, with the list of all answers\n\n## Films and series\n\n${showPages.map(([t, k]) => `- [How much of ${full(t)} is already real?](${site}/t/${k}/)`).join('\n')}\n\n## Ideas\n\n${ideas.map((i) => `- [${i.name}](${site}/${ideaPath(i)}): ${i.seen[0][0]} (${i.seen[0][1]}). ${statusLine(i)}. ${verdict(i)} ${i.today}`).join('\n')}\n`;
}
export function llmsFull(site, ideas) {
  return `${head(site, ideas)}\n${ideas.map((i) => `## ${i.name}\n\nPage: ${site}/${ideaPath(i)}\nStatus: ${statusLine(i)}. ${verdict(i)}\nOn screen: ${i.seen.map((x) => `${x[0]} (${x[1]})`).join(', ')}\nIn ${i.seen[0][0]}: ${i.screen}\n${i.seen.slice(1).map((x) => `In ${x[0]}: ${x[2]}\n`).join('')}Today: ${i.today}\nStill missing: ${i.gap}\n${i.next ? `Next change to watch: ${i.next}\n` : ''}\nHistory:\n\n${i.log.map(([d, s, t, u, c]) => `- ${d}, ${s === 'note' ? 'update' : LABEL[s].toLowerCase()}: ${t}${u ? ` Source: ${u}${c ? ` (checked ${c})` : ' (not checked yet)'}` : ''}`).join('\n')}\n`).join('\n')}`;
}
// Full name of a film for a title: the site shortens this one.
export const full = (t) => (t === '2001' ? '2001: A Space Odyssey' : t);
// Links to every film page and every idea. They stay in the page after app.js runs, so all crawlers can follow them.
export const linksHtml = (ideas, showPages) => `<section class="band extra links"><details><summary>All films, series and ideas</summary><h3>Films and series</h3><ul>${showPages.map(([t, k]) => `<li><a href="t/${k}/">${esc(full(t))}</a></li>`).join('')}</ul><h3>Ideas</h3><ul>${ideas.map((i) => `<li><a href="${ideaPath(i)}" data-id="${i.id}">${esc(i.name)}</a></li>`).join('')}</ul></details></section>`;
// RSS feed with the latest status changes and updates.
export function feed(site, ideas, n = 40) {
  const x = (t) => esc(t), day = (d) => new Date(`${d}${d.length === 4 ? '-01-01' : d.length === 7 ? '-01' : ''}T12:00:00Z`).toUTCString();
  const rows = ideas.flatMap((i) => i.log.filter((l) => l[1] !== 'idea').map((l) => [i, l])).sort((a, b) => (a[1][0] < b[1][0] ? 1 : -1)).slice(0, n);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>was fiction</title><link>${site}/</link><description>Science fiction ideas that become real: status changes and updates.</description><language>en</language><atom:link href="${site}/feed.xml" rel="self" type="application/rss+xml"/>\n${rows.map(([i, [d, s, t]]) => `<item><title>${x(`${i.name}: ${s === 'note' ? 'update' : LABEL[s].toLowerCase()}`)}</title><link>${site}/${ideaPath(i)}</link><guid isPermaLink="false">${i.id}-${d}-${s}</guid><pubDate>${day(d)}</pubDate><description>${x(t)}</description></item>`).join('\n')}\n</channel></rss>\n`;
}
export { slug, root };
