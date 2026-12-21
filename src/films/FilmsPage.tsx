import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { book } from "../../domain/catalog";
import type { Film } from "../../domain/Film";
import { FILMS_REPO } from "../../films/config";
import type { Box } from "../../films/FlipAnimator";
import { PreviewScheduler } from "../../films/PreviewScheduler";
import { Clock } from "../../lib/clock";
import { MasonryLayout } from "../../lib/MasonryLayout";
import { FaText } from "../../lib/numerals";
import { useStore } from "../../lib/Store";
import { films, router } from "../../app/services";
import { Colophon } from "../Colophon";
import { SiteHeader } from "../SiteHeader";
import { FilmTile } from "./FilmTile";
import { Theater } from "./Theater";

interface View { id: string; phase: "open" | "closing"; direction: -1 | 0 | 1; origin: Box | null }
type Placed = { x: number; y: number; width: number; height: number };

/** The Films tab: a masonry wall of films made with code. The route (`#/films/<id>`) decides which film is open. */
export function FilmsPage({ routeId, routeCode }: { routeId: string | null; routeCode: boolean }) {
  const state = useStore(films);
  const catalog = state.catalog;
  const [filter, setFilter] = useState("all");
  const [width, setWidth] = useState(0);
  const [view, setView] = useState<View | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const origin = useRef<Box | null>(null);
  const pushed = useRef(false);
  const last = useRef(new Map<string, Placed>());
  const scheduler = useMemo(() => new PreviewScheduler(2, 0.6), []);

  useEffect(() => { void films.load(); document.title = `فیلم‌ها · ${book.title}`; return () => { document.title = book.title; }; }, []);
  useEffect(() => () => scheduler.dispose(), [scheduler]);

  // the route is the source of truth for which film is open
  useEffect(() => {
    if (!catalog) return;
    const film = routeId ? catalog.find(routeId) : null;
    if (routeId && !film) { router.replace({ name: "films", id: null }, true); return; }
    const from = origin.current;
    origin.current = null;
    if (!film) pushed.current = false;
    setView((v) => {
      if (film) {
        if (!v || v.phase === "closing") return { id: film.id, phase: "open", direction: 0, origin: v ? null : from };
        if (v.id === film.id) return v;
        const prev = catalog.find(v.id);
        return { id: film.id, phase: "open", direction: prev && film.index > prev.index ? 1 : -1, origin: null };
      }
      return v ? { ...v, phase: "closing" } : v;
    });
  }, [routeId, catalog]);

  const open = useCallback((film: Film, box: Box) => {
    origin.current = box;
    pushed.current = true;
    router.push({ name: "films", id: film.id, code: false });
  }, []);
  const close = useCallback(() => {
    if (pushed.current) { pushed.current = false; history.back(); }
    else router.replace({ name: "films", id: null }, true);
  }, []);
  const go = useCallback((id: string) => router.replace({ name: "films", id, code: routeCode }, true), [routeCode]);
  const setMode = useCallback((m: "film" | "code") => { if (routeId) router.replace({ name: "films", id: routeId, code: m === "code" }, true); }, [routeId]);
  const step = useCallback((dir: -1 | 1) => {
    const cur = view && catalog?.find(view.id);
    if (catalog && cur) go(catalog.neighbor(cur.id, dir).id);
  }, [catalog, view, go]);
  const finishClose = useCallback(() => setView(null), []);

  const ready = state.status === "ready" && catalog;
  useLayoutEffect(() => {
    const el = grid.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ready]);

  const visible = useMemo(() => (catalog ? catalog.filter(filter) : []), [catalog, filter]);
  const layout = useMemo(() => (width > 0 ? MasonryLayout.compute(visible.map((f) => ({ id: f.id, ratio: f.tileRatio })), width, true) : null), [visible, width]);
  const languages = useMemo(() => (catalog ? catalog.languages() : []), [catalog]);
  const openFilm = view && catalog ? catalog.find(view.id) : null;

  return (
    <>
      <main className="films" inert={view !== null}>
        <SiteHeader active="films" />

        <section className="films-hero">
          <p className="eyebrow">Films · Made with code</p>
          <h1>فیلم‌ها</h1>
          <p className="desc">ویدیوهایی که با کد ساخته می‌شوند. هر فیلم را ببینید و کدِ کاملِ آن را همان‌جا، کنارش بخوانید.</p>
          {ready && (
            <dl className="facts">
              <div><dt>فیلم</dt><dd>{FaText.digits(catalog.size)}</dd></div>
              <div><dt>زمان</dt><dd>{Clock.duration(catalog.totalSeconds)}</dd></div>
              <div><dt>فایل کد</dt><dd>{FaText.digits(catalog.films.reduce((n, f) => n + f.files.filter((x) => x.viewable).length, 0))}</dd></div>
            </dl>
          )}
        </section>

        {state.status === "error" && !catalog && (
          <div className="empty">
            <p>بارگذاری فیلم‌ها ممکن نشد. اتصال اینترنت را بررسی کنید.</p>
            <button type="button" className="btn primary retry" onClick={() => void films.load(true)}>تلاش دوباره</button>
          </div>
        )}
        {(state.status === "loading" || state.status === "idle") && !catalog && <div className="skel" aria-busy="true" aria-label="در حال بارگذاری"><i /><i /><i /></div>}
        {ready && catalog.size === 0 && <p className="empty">هنوز فیلمی اضافه نشده است.</p>}

        {ready && catalog.size > 0 && (
          <section className="reel" aria-label="فیلم‌ها">
            {languages.length > 1 && (
              <div className="fchips" role="group" aria-label="فیلتر زبان">
                <button type="button" className="fchip" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>همه</button>
                {languages.map((l) => <button key={l.id} type="button" className="fchip" aria-pressed={filter === l.id} onClick={() => setFilter(l.id)} dir="ltr">{l.label}</button>)}
              </div>
            )}
            <div className="masonry" ref={grid} style={{ height: layout ? layout.height : undefined }}>
              {layout && catalog.films.map((film) => {
                const placed = layout.placements.get(film.id);
                if (placed) last.current.set(film.id, placed);
                const p = placed ?? last.current.get(film.id) ?? { x: 0, y: 0, width: 0, height: 0 };
                return <FilmTile key={film.id} film={film} x={p.x} y={p.y} width={p.width} height={p.height} hidden={!placed} scheduler={scheduler} onOpen={open} />;
              })}
            </div>
            <p className="reel__hint">روی یک فیلم بزنید تا خودِ فیلم و کدِ آن باز شود.</p>
          </section>
        )}

        <Colophon repo={FILMS_REPO} label="github.com/theorygambit/films" />
      </main>

      {view && catalog && openFilm && (
        <Theater catalog={catalog} film={openFilm} phase={view.phase} direction={view.direction} origin={view.origin}
          mode={routeCode ? "code" : "film"} onMode={setMode} onClose={close} onStep={step} onPick={go} onClosed={finishClose} />
      )}
    </>
  );
}
