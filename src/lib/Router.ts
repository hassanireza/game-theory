import { Store } from "./Store";

export type Route = { name: "library" } | { name: "read"; key: string } | { name: "films"; id: string | null; code?: boolean };

/** Hash router: works on GitHub Pages under any base path with no server rewrites. */
export class Router extends Store<Route> {
  constructor() {
    super(Router.parse(location.hash));
    addEventListener("hashchange", () => this.set(Router.parse(location.hash)));
  }

  static parse(hash: string): Route {
    const f = /^#\/films(?:\/([\w-]+)(?:\/(code))?)?\/?$/.exec(hash);
    if (f) return { name: "films", id: f[1] ?? null, code: Boolean(f[2]) };
    const m = /^#\/read\/(.+)$/.exec(hash);
    return m ? { name: "read", key: Router.keyFromPath(decodeURIComponent(m[1])) } : { name: "library" };
  }
  /** "prisoners-dilemma/2" ↔ "prisoners-dilemma:2" (colon is awkward in URLs) */
  static keyFromPath(p: string) { return p.replace("/", ":"); }
  static pathFromKey(k: string) { return k.replace(":", "/"); }
  static href(route: Route) {
    if (route.name === "read") return `#/read/${Router.pathFromKey(route.key)}`;
    if (route.name === "films") return route.id ? `#/films/${route.id}${route.code ? "/code" : ""}` : "#/films";
    return "#/";
  }

  push(route: Route) { location.hash = Router.href(route); }
  /**
   * Update the URL without growing history (used while paging).
   * Pass `notify` when the route itself drives what is on screen (the films theater), so subscribers update too.
   */
  replace(route: Route, notify = false) {
    history.replaceState(null, "", Router.href(route));
    if (notify) this.set(route);
  }
}
