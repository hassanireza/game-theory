<div align="center">

<img src="public/icons/mark.svg" width="72" alt="" />

# نظریه بازی‌ها · Game Theory

**A Farsi, right-to-left book app with real page-turning — plus EPUB and print-PDF editions.**
هر مبحث، چهار صفحه.

[**Read online**](https://theorygambit.github.io/gameTheory/) · [EPUB](public/downloads/game-theory.epub) · [Print PDF (A5)](public/downloads/game-theory-print-a5.pdf)

</div>

## What it is

A single-book PWA in the spirit of Apple Books: grab a page and it curls; tap the outer edges to turn; tap the middle for
the table of contents, text size, themes and bookmarks. Pages are the art-directed slides of the series, re-rendered natively
from structured JSON so they reflow to any screen. Everything is 100 % Farsi and right-to-left — the UI, the book, the EPUB.

- **Page curl** built from a cylinder model (DOM strips, mirrored flap, cast shadows) — `src/reader/`
- **Reader**: contents, bookmarks, text size, three themes (paper / white / night), slide transition for reduced motion
- **Library**: cover, resume, search, per-topic progress, downloads
- **PWA**: installable, works offline, app icon for the iOS home screen
- **Downloads**: EPUB 3 (RTL, reflowable, Vazirmatn embedded) and an A5-landscape print PDF (two pages per sheet, black on white)

## Develop

```bash
npm install
npm run dev            # http://localhost:5173 (live reload)
npm run check          # validate content + unit tests
npm run build          # → dist/
```

Node 20+. The build is plain esbuild (`scripts/build.ts`): no framework tooling to configure.

## Deploy (GitHub Pages)

1. Repo → **Settings → Pages → Build and deployment → Source: GitHub Actions** (one-time).
2. Push to `main`. `.github/workflows/deploy.yml` validates, tests, builds and publishes to
   `https://theorygambit.github.io/gameTheory/`.

All URLs are relative and routing is hash-based, so it works under `/gameTheory/` with no server rewrites.

**On iPhone:** open the site in Safari → Share → *Add to Home Screen*. The icon is `public/icons/apple-touch-icon.png`.

## Films tab

`#/films` is a second tab next to the book: a masonry wall of videos made with code. Tap a film to open the theater
(video, details, and the project's source with a file tree). Nothing about the films lives in this repo. At run time the
site reads `manifest.json`, posters, videos and source files from the **`theorygambit/films`** repo, published with GitHub
Pages at `https://theorygambit.github.io/films/`. Adding a film never needs a change or a rebuild here.

- The address is one constant in [`src/films/config.ts`](src/films/config.ts).
- Local testing against a local copy of the films repo:
  ```bash
  # in the films repo
  node scripts/build-manifest.mjs _site && npx http-server _site --cors -p 8080
  # in this repo, then open http://localhost:5173/?filmsBase=http://localhost:8080/#/films
  npm run dev
  ```
- Routes: `#/films` (wall), `#/films/<id>` (theater, shareable). Back closes the theater.
- The service worker ignores everything outside its own scope, so the films repo (same origin) is never cached by it.

## Add more theories

Drop a JSON file into `content/topics/` (or import slide HTML) — see [`content/README.md`](content/README.md). The app, EPUB and
PDF all pick it up; parts, numbering, search, progress and bookmarks need no code changes.

```bash
npm run import:html -- path/to/new-topic.html
npm run check
npm run build:downloads    # regenerate EPUB + print PDF
```

## Architecture

```
content/            book.json (parts) + topics/*.json     ← the only thing you edit to add topics
src/
  domain/           Book → Part → Topic → BookPage         (immutable aggregate, stable page keys)
  lib/              Store, PersistentStore, Router, FaText (Persian digits + search normalisation)
  services/         SettingsStore, ProgressStore           (observable, persisted)
  reader/           PageTurner (gestures) · PageTransition (Curl | Slide strategies) · curlMath · Tween
  ui/               React components (Library, Reader, Pager, PageView, sheets)
  design/brand.ts   logo mark, app icon, cover — pure SVG builders shared with the build scripts
  styles/           tokens.css (design system) · page.css (the book's pages) · reader.css · library.css
scripts/            build, dev, import-html, build-epub, build-print-pdf, build-assets, validate-content
```

## Design system

Swiss / International Typographic Style: one typeface (Vazirmatn), hierarchy by weight and scale, a strict 4 px grid,
hairline rules instead of boxes, asymmetric whitespace, and a single accent (diamond blue) reserved for emphasis —
the equilibrium cell in the logo, the progress pips, the bookmark. Tokens live in `src/styles/tokens.css`.

| Token | Paper | Night |
|---|---|---|
| ground | `#e6e3da` | `#0d1013` |
| ink | `#08090b` | `#e6e3da` |
| accent | `#4a6a84` | `#94bcd8` |

The mark is a 2×2 payoff matrix — a circle, a cross and the equilibrium diamond — drawn in the same round-capped line
language as the page illustrations. Regenerate icons and cover after editing `src/design/brand.ts`: `npm run build:assets`.
