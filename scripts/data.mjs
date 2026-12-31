// The ideas are in several files, in case order: ideas.json, ideas-2.json, ideas-3.json...
// Each one stays under 60 KB, because the GitHub connector of the agents sends 64 KB at most.
import { readFileSync, readdirSync } from 'node:fs';
const DIR = 'public/data/', nr = (f) => +(/-(\d+)/.exec(f)?.[1] || 1);
export const PARTS = readdirSync(DIR).filter((f) => /^ideas(-\d+)?\.json$/.test(f)).sort((a, b) => nr(a) - nr(b));
export const readIdeas = () => PARTS.flatMap((f) => JSON.parse(readFileSync(DIR + f, 'utf8')));
export const sizes = () => PARTS.map((f) => [f, readFileSync(DIR + f).length]);
// The published site has one file with all the ideas.
export const toJson = (ideas) => `[\n${ideas.map((i) => JSON.stringify(i)).join(',\n')}\n]\n`;
