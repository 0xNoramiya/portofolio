# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

The personal portfolio of Muhammad Rifqi Haikal (kudaliar), served at https://portfolio.kudaliar.id by Cloudflare Pages. It is hand-written static HTML, CSS, and vanilla JS. There is no package.json, build step, framework, linter, or test suite.

The repo root is the site root, and everything in it is deployed. That includes this file, so keep anything that shouldn't be public out of it.

The blog at blog.kudaliar.id is a separate Astro repo at `/home/kuda/blog`.

## Previewing

Serve the repo root over HTTP. Opening the files directly (file://) breaks them, because `lab/` and `404.html` use root-absolute URLs.

```sh
python3 -m http.server 8000   # http://localhost:8000/, /lab/, /404.html
npx wrangler pages dev .      # also applies _headers, so CSP violations show up
```

A plain static server ignores `_headers`, so it won't catch anything that breaks the CSP.

## Constraints from `_headers`

The CSP is `default-src 'none'` and allows only `'self'` for scripts, styles, fonts, and images, plus `data:` images. That means:

- **No inline code.** Don't use inline `<script>` code, `<style>` blocks, `style=""` attributes, or `on*=` handlers. The JSON-LD block in `index.html` is allowed because the browser treats it as data and never runs it.
- **No third-party origins.** Fonts are self-hosted in `assets/fonts/`, and the site uses no CDN or analytics.
- **No form submission.** `form-action 'none'` blocks submits. The lab's form is handled in JS, and its buttons stay `disabled` until `lab.js` enables them.

## How the pages fit together

The design follows https://www.nabilkaz.com/: a light page (with a matching dark mode via `prefers-color-scheme`) where one serif sentence is surrounded by small "desk objects", followed by plain lists in one narrow column.

| Page | Loads |
|---|---|
| `index.html` | `styles.css`, `script.js` (relative paths) |
| `lab/index.html` | `/styles.css`, `/lab/lab.css`, `/lab/lab.js` |
| `404.html` | `/styles.css`, `/404.css`, `/404.js` |

- **`styles.css` is shared by all three pages.** It holds the `@font-face` rules (Newsreader 500 for headlines, DM Sans for body text, JetBrains Mono for labels), the colour tokens on `:root`, and the shared pieces: the `.top`/`.nav` header, the `.obj` desk-object card, the `.cubes`/`.widget-label` device styles, the `.label`/`.row` list styles, and `.footer`. `lab.css` and `404.css` load after it and add only page-specific rules. If you rename or restyle a shared class, check all three pages.
- **The hero switches layout at 1200px.** At 1200px and wider, `.hero` is a CSS grid that places each object around the `h1` via `grid-template-areas`. Below that it's a centred, wrapping pile where each object is tilted through its `--tilt` custom property.
- **`404.html` must keep root-absolute URLs.** Cloudflare Pages serves it for any unknown path, at any depth. `404.js` echoes the requested path into the route card, and it must stay text-only, because the path is visitor-controlled.
- **Each JS file is a self-contained IIFE** loaded with `defer`, with no modules and no dependencies. `script.js` runs the Banjarmasin clock (`Asia/Makassar`), the record card's tabs, and the footer year.
- **The page must read correctly without JS.** Without JS, the clock shows "UTC+8" and the record card stays on its first tab. In the lab, the buttons ship `disabled` and `lab.js` enables them.
- **Motion respects reduced-motion settings.** CSS gates it behind `@media (prefers-reduced-motion: no-preference)`: the hero objects settle in once, and the ECG trace sweeps.

## Findings section

Findings are `<li class="row" id="…">` rows grouped under one `h3.group` per protocol. Each row links to its Sherlock or Cantina page.

- **Keep the IDs stable.** The lab links to `/#rf-01`, and the deployed site's section anchors (`#findings`, `#tooling`, `#writing`, `#about`, `#contact`) may be linked from elsewhere.
- **Update the counts by hand** when you add or remove a finding. They are hard-coded in:
  - the `<meta name="description">` and `og:description`
  - the `#findings-label` severity split ("5 medium · 2 low")
  - the hero widget: the seven `.cube` SVGs (`.is-medium` marks a medium) and its "7 on Sherlock + Cantina" note
  - the record card's "findings 7" tab and its per-protocol counts

**Disclosure embargo:** the XRP Ledger findings (`xrpl-01` to `xrpl-04`) stay at public-title level, marked "Embargoed", until Sherlock publishes the contest report.

- Before lifting the embargo, check that the `report` field at `https://audits.sherlock.xyz/api/contests/1260` is non-null.
- The full case files are kept outside this repo, in `~/audit/portfolio-xrpl-case-files.html`.
- Any test output quoted on the page must be verbatim.

## The flag hunt

The site hides a multi-stage puzzle in which each stage's clue points to the next. `grep -rn "Stage [0-9] of"` finds every clue.

- When you edit a file that holds a clue, keep the chain and the stage numbering intact.
- Never write the answer or the flag into the repo.
- In `lab/lab.js`, `CIPHERTEXT` is the flag XORed with the SHA-512 hash of the answer's decimal string. The answer depends on the pool constants (`INITIAL_IN`, `INITIAL_OUT`) and on the rounding in `getAmountIn`. If you change any of these, work out the new answer and regenerate `CIPHERTEXT`.
- `thanks.txt` lists the people who solved the hunt or reported an issue, and `security.txt` links to it.

## Conventions

- **Formatting:** no formatter config is checked in, but the code follows Prettier defaults: 2-space indents, double quotes, and trailing commas. In `<meta>` tags, `content` comes before `name` or `property`.
- **Comments:** keep them short and about *why*. Each CSS section starts with a one-sentence comment on what that part of the design does, for example `/* The record: one narrow column of plain lists, label first. */`.
- **Upkeep:** when you change a page, update its `<lastmod>` in `sitemap.xml`. `.well-known/security.txt` has an `Expires` date (now 2027-06-30) that must be moved forward before it passes.
