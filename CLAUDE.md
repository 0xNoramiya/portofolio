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

The site uses a shared masthead, Inter Display, DM Sans, JetBrains Mono and local illustrations. Serve it at the domain root. There is no build or runtime dependency.

| Page | Loads |
|---|---|
| `index.html` | `styles.css`, `script.js` |
| `lab/index.html` | `/styles.css`, `/lab/lab.css`, `/lab/lab.js`, `/script.js` |
| `404.html` | `/styles.css`, `/404.css`, `/404.js`, `/script.js` |

- The top of `script.js` handles the mobile navigation on all three pages. The rest runs only on the homepage. Keep the masthead markup consistent.
- The anatomy viewer starts with the heart. The other two illustrations load on demand. Keep the plate names, filenames in `assets/plates/`, and alternative text in sync with `script.js`. Check the magnifier with arrow keys, a pointer and touch.
- The clock uses Asia/Makassar. Without JavaScript, UTC+8 is displayed, the mobile navigation remains visible and all ten projects can be read using native disclosures. The lab simulator only enables its buttons after its script loads.
- Project filters match space-separated `data-category` values to the visible filter text. Update the work and podium totals when changing rows. The writing links and count are a handpicked snapshot of the blog feed.
- Test light and dark modes, reduced motion and keyboard navigation. Verify the lab and 404 after shared style edits.
- `404.html` needs root-absolute paths so it can be served for unknown routes at any depth. The requested path in `404.js` is visitor-controlled and must stay text-only.

## Audits

The Audits section shows 50+ findings across all protocols and seven contest ranks. Update metadata and the corresponding visible totals together when they change.

Keep the public section anchors `#findings`, `#projects`, `#tooling`, `#writing`, `#podiums`, `#about` and `#contact` stable. The lab links back to `/#findings`. Old finding bookmarks also lead to the audit record.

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
