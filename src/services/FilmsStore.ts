import { FilmCatalog } from "../domain/Film";
import { FILMS_BASE } from "../films/config";
import { Store } from "../lib/Store";

export interface FilmsState {
  status: "idle" | "loading" | "ready" | "error";
  catalog: FilmCatalog | null;
}

/** Loads `manifest.json` from the films repo once per visit (and again on retry). */
export class FilmsStore extends Store<FilmsState> {
  constructor() { super({ status: "idle", catalog: null }); }

  async load(force = false): Promise<void> {
    if (!force && (this.state.status === "loading" || this.state.status === "ready")) return;
    this.set({ status: "loading", catalog: this.state.catalog });
    try {
      const res = await fetch(`${FILMS_BASE}manifest.json`, { cache: "no-cache" });
      if (!res.ok) throw new Error(`manifest ${res.status}`);
      this.set({ status: "ready", catalog: FilmCatalog.fromManifest(await res.json(), FILMS_BASE) });
    } catch {
      this.set({ status: "error", catalog: this.state.catalog });
    }
  }
}
