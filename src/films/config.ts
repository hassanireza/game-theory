/**
 * Where the films live: the `theorygambit/films` repo, published with GitHub Pages.
 * Everything the Films tab shows (manifest, posters, videos, source code) is read from here at run time,
 * so adding a film never needs a change or a rebuild of this site.
 *
 * Local testing: serve a built films repo with CORS and open the site with `?filmsBase=http://localhost:8080/`
 *   node scripts/build-manifest.mjs _site && npx http-server _site --cors -p 8080
 */
const DEFAULT_BASE = "https://theorygambit.github.io/films/";

function resolveBase(): string {
  try {
    const override = new URLSearchParams(location.search).get("filmsBase");
    if (override && /^https?:\/\//.test(override)) return override.endsWith("/") ? override : `${override}/`;
  } catch { /* not in a browser */ }
  return DEFAULT_BASE;
}

export const FILMS_BASE = resolveBase();
export const FILMS_REPO = "https://github.com/theorygambit/films";
