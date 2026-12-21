import { FaText } from "../lib/numerals";
import { Clock } from "../lib/clock";

export type Tile = "wide" | "square" | "portrait" | "tall";

export interface FilmFile { path: string; size: number; lang: string | null; viewable: boolean }
export interface FilmSpec { label: string; value: string }

/** One entry of `manifest.json`, written by `scripts/build-manifest.mjs` in the films repo. */
export interface FilmData {
  id: string;
  title: string;
  titleEn: string;
  subtitle: string;
  date: string;
  blurb: string;
  tags: string[];
  specs: FilmSpec[];
  run: string;
  focus: number;
  tile?: Tile;
  duration: number;
  width: number;
  height: number;
  fps: number;
  videoBytes: number;
  video: string;
  poster: string;
  preview: string;
  codeRoot: string;
  main: string;
  files: FilmFile[];
}

const TILE_RATIO: Record<Tile, number> = { wide: 1.6, square: 1, portrait: 0.8, tall: 0.62 };

export const LANGUAGE_LABEL: Record<string, string> = {
  python: "Python", javascript: "JavaScript", typescript: "TypeScript", html: "HTML", css: "CSS", glsl: "GLSL",
  shell: "Shell", json: "JSON", markdown: "Markdown", yaml: "YAML", plain: "متن",
};

export class Film {
  readonly id: string;
  readonly title: string;
  readonly titleEn: string;
  readonly subtitle: string;
  readonly date: string;
  readonly blurb: string;
  readonly tags: readonly string[];
  readonly run: string;
  readonly focus: number;
  readonly duration: number;
  readonly fps: number;
  readonly main: string;
  readonly files: readonly FilmFile[];
  readonly index: number;
  private readonly data: FilmData;
  private readonly base: string;

  constructor(data: FilmData, index: number, base: string) {
    this.data = data;
    this.base = base;
    this.index = index;
    this.id = data.id;
    this.title = data.title;
    this.titleEn = data.titleEn ?? "";
    this.subtitle = data.subtitle ?? "";
    this.date = data.date;
    this.blurb = data.blurb ?? "";
    this.tags = data.tags ?? [];
    this.run = data.run ?? "";
    this.focus = data.focus ?? 50;
    this.duration = data.duration;
    this.fps = data.fps || 30;
    this.main = data.main;
    this.files = data.files ?? [];
  }

  /** "۰۱", "۰۲" … */
  get number(): string { return FaText.digits(String(this.index + 1).padStart(2, "0")); }
  get year(): string { return FaText.digits(this.date.slice(0, 4)); }
  get durationLabel(): string { return Clock.duration(this.duration); }

  /** Native aspect ratio of the video (width / height). */
  get aspect(): number { return this.data.width / this.data.height; }

  get tile(): Tile {
    if (this.data.tile && this.data.tile in TILE_RATIO) return this.data.tile;
    const a = this.aspect;
    return a < 0.7 ? "tall" : a < 0.9 ? "portrait" : a < 1.25 ? "square" : "wide";
  }
  get tileRatio(): number { return TILE_RATIO[this.tile]; }

  get mainFile(): FilmFile | undefined { return this.files.find((f) => f.path === this.main) ?? this.files.find((f) => f.viewable); }
  /** Language of the main source file: what the tile and the filter show. */
  get language(): string { return this.mainFile?.lang ?? "plain"; }
  get languageLabel(): string { return LANGUAGE_LABEL[this.language] ?? this.language; }

  /** "۱۰۸۰×۱۹۲۰، ۳۰ فریم، ۱:۴۴" followed by the specs given in film.json. */
  get specs(): FilmSpec[] {
    const d = this.data;
    const output = `${FaText.digits(d.width)}×${FaText.digits(d.height)}، ${FaText.digits(Math.round(d.fps))} فریم بر ثانیه، ${this.durationLabel}`;
    return [{ label: "خروجی", value: output }, ...(d.specs ?? [])];
  }

  get videoBytes(): number { return this.data.videoBytes; }
  get posterUrl(): string { return this.url(this.data.poster); }
  get videoUrl(): string { return this.url(this.data.video); }
  get previewUrl(): string { return this.url(this.data.preview || this.data.video); }
  /** Folder of this film's source on GitHub, relative to the repo root. */
  get codePath(): string { return this.data.codeRoot; }

  fileUrl(path: string): string {
    return this.url(this.data.codeRoot + path.split("/").map(encodeURIComponent).join("/"));
  }
  private url(path: string): string { return /^https?:\/\//i.test(path) ? path : this.base + path.replace(/^\/+/, ""); }

  get fullTitle(): string { return this.subtitle ? `${this.title}: ${this.subtitle}` : this.title; }
}

export interface LanguageCount { id: string; label: string; count: number }

export class FilmCatalog {
  readonly films: readonly Film[];
  private readonly byId: Map<string, Film>;

  constructor(films: Film[]) {
    this.films = films;
    this.byId = new Map(films.map((f) => [f.id, f]));
  }

  /** Validates the manifest loosely: a bad entry is skipped, a bad document is an error. */
  static fromManifest(json: unknown, base: string): FilmCatalog {
    const doc = json as { version?: number; films?: unknown } | null;
    if (!doc || doc.version !== 1 || !Array.isArray(doc.films)) throw new Error("unsupported films manifest");
    const valid = (doc.films as Partial<FilmData>[]).filter(
      (f): f is FilmData => Boolean(f && typeof f.id === "string" && f.video && f.poster && Array.isArray(f.files) && f.width && f.height && f.duration),
    );
    return new FilmCatalog(valid.map((d, i) => new Film(d, i, base)));
  }

  get size(): number { return this.films.length; }
  get totalSeconds(): number { return this.films.reduce((n, f) => n + f.duration, 0); }
  find(id: string | null): Film | null { return id ? (this.byId.get(id) ?? null) : null; }

  languages(): LanguageCount[] {
    const seen = new Map<string, LanguageCount>();
    for (const f of this.films) {
      const e = seen.get(f.language) ?? { id: f.language, label: f.languageLabel, count: 0 };
      e.count += 1;
      seen.set(f.language, e);
    }
    return [...seen.values()].sort((a, b) => b.count - a.count);
  }

  filter(language: string): Film[] { return language === "all" ? [...this.films] : this.films.filter((f) => f.language === language); }

  /** The film `dir` steps away, wrapping around the ends. */
  neighbor(id: string, dir: -1 | 1): Film {
    const n = this.films.length;
    const i = this.films.findIndex((f) => f.id === id);
    return this.films[(((i < 0 ? 0 : i) + dir) % n + n) % n];
  }
}
