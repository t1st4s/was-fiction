# Was Fiction

**[wasfiction.com](https://wasfiction.com)**

Tracks when ideas from sci-fi films and series become real: dates, statuses, sources and infographics.

`public/` is the whole site: plain HTML, CSS and JavaScript, with no framework. The ideas are in `public/data/ideas.json`, `ideas-2.json` and the next ones, in case order. Each file stays under 60 KB. The build joins them, and the site publishes one `data/ideas.json`.

The game "Which came first: Black Mirror or real life?" is at `/play/`. Its questions come from the same data: `public/quiz.js` compares the year of each episode with the first `possible`, `somewhere` or `widespread` entry. A link that ends with `#r421-7` gives the same questions as round 421, with 7 as the score to beat.

## Work on it

Run `npm install`, then `npm start`. Test the data with `npm run check`. Build the site and the share previews with `npm run build -- https://your-site`.

The build also writes what search engines and AI assistants read without JavaScript (`scripts/seo.mjs`): the case file and the list of ideas inside each page, structured data, `robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt` and the news feed `feed.xml`.

## How a status changes

1. A pull request changes the ideas files in `public/data/`, with a date and a source for each change.
2. The check job tests the data and attaches share images for each changed idea.
3. The owner reads the pull request, then merges or closes it.

## Statuses

| Status | Meaning |
| --- | --- |
| `idea` | Only on screen. |
| `possible` | Shown to work in a lab, a demo or a trial. |
| `somewhere` | Real people use it outside a test, in at least one place. |
| `widespread` | Easy for ordinary people to get and use. |

When a case is in doubt, it keeps the lower status.

## Data format

```json
{
  "id": "robotaxi", "case": 8, "name": "A taxi with no driver", "short": "Robotaxi", "icon": "taxi",
  "seen": [["Total Recall", 1990], ["I, Robot", 2004, "What happens in this film."]],
  "screen": "What happens in the first film.",
  "today": "What exists now.",
  "gap": "What is still missing.",
  "next": "Optional. The event that would change the status.",
  "log": [
    ["1990", "idea", "First time on screen."],
    ["2020-10", "somewhere", "What happened.", "https://source", "2026-12-23"],
    ["2026-09", "note", "Progress or a setback with the same status.", "https://source"]
  ]
}
```

- `seen` lists each film or episode with the idea. Write episodes as `Black Mirror: Metalhead`. The episode must be in `public/data/shows.json`.
- The first film in `seen` is the oldest one, and `screen` describes it. Each other film needs its own text of 96 characters or fewer. The visitor can choose any of them for the share card, and each one has its own address for previews.
- An entry can be older than the `idea` entry. The site then says that reality was first.
- There is no status field. The status is the last status in `log`.
- Each `log` entry is: date, status or `note`, text, source link, date of the last source check.
- A link with no check date shows as "source not checked yet" on the site.

## Images

The pictograms are original. The fonts are modified versions of Anybody and Instrument Sans (SIL Open Font License, see `public/fonts`).
