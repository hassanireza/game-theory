import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Film, FilmCatalog } from "../../domain/Film";
import { FlipAnimator, type Box } from "../../films/FlipAnimator";
import type { PlayerController } from "../../films/PlayerController";
import { book } from "../../domain/catalog";
import { FaText } from "../../lib/numerals";
import { Icon } from "../Icon";
import { CodePanel } from "./CodePanel";
import { FilmInfo } from "./FilmInfo";
import { NavRail } from "./NavRail";
import { VideoPlayer } from "./VideoPlayer";

export interface TheaterProps {
  catalog: FilmCatalog;
  film: Film;
  phase: "open" | "closing";
  /** -1 previous, 1 next, 0 opened directly: drives the enter animation */
  direction: -1 | 0 | 1;
  /** where the tapped tile sat, for the morph; null when deep-linked */
  origin: Box | null;
  onClose(): void;
  onStep(dir: -1 | 1): void;
  onPick(id: string): void;
  /** the exit animation has finished */
  onClosed(): void;
}

/**
 * The viewing room. Opens by morphing the tapped tile into the video frame and closes by morphing back.
 * Phone: the video is pinned on top, info and code scroll beneath it.
 * Desktop: video and info on the right (start side), a full-height code viewer on the left.
 */
export function Theater({ catalog, film, phase, direction, origin, onClose, onStep, onPick, onClosed }: TheaterProps) {
  const root = useRef<HTMLDivElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const code = useRef<HTMLDivElement>(null);
  const frameEl = useRef<HTMLDivElement | null>(null);
  const player = useRef<PlayerController | null>(null);
  const first = useRef(true);
  const [entered, setEntered] = useState(false);

  const setFrame = useCallback((el: HTMLDivElement | null) => { frameEl.current = el; }, []);
  const setPlayer = useCallback((c: PlayerController | null) => { player.current = c; }, []);

  // take focus, lock the page behind
  useEffect(() => {
    document.documentElement.classList.add("has-theater");
    const previous = document.activeElement as HTMLElement | null;
    root.current?.focus({ preventScroll: true });
    return () => { document.documentElement.classList.remove("has-theater"); previous?.focus?.({ preventScroll: true }); };
  }, []);

  useEffect(() => {
    document.title = `${film.title} · ${book.title}`;
  }, [film.title]);

  // opening morph, once, for the film that was tapped
  useLayoutEffect(() => {
    const frame = frameEl.current;
    if (!frame || !first.current) return;
    first.current = false;
    void (async () => {
      if (origin) await FlipAnimator.play(frame, origin, FlipAnimator.box(frame), false);
      else await FlipAnimator.fade(frame, false);
      setEntered(true);
    })();
  }, []);

  // closing morph: back into the tile that represents this film
  useEffect(() => {
    if (phase !== "closing") return;
    let off = false;
    player.current?.pause();
    setEntered(false);
    scroll.current?.scrollTo({ top: 0 });
    void (async () => {
      const frame = frameEl.current;
      if (frame) {
        const tile = document.querySelector<HTMLElement>(`[data-film-id="${film.id}"]`);
        let target = tile ? FlipAnimator.box(tile) : null;
        if (tile && target && (target.y + target.height < 0 || target.y > window.innerHeight)) {
          tile.scrollIntoView({ block: "center", behavior: "instant" });
          target = FlipAnimator.box(tile);
        }
        if (target && target.width > 0) await FlipAnimator.play(frame, target, FlipAnimator.box(frame), true);
        else await FlipAnimator.fade(frame, true);
      }
      if (!off) onClosed();
    })();
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const toTop = () => scroll.current?.scrollTo({ top: 0 });
  const step = useCallback((dir: -1 | 1) => { if (phase === "open") { toTop(); onStep(dir); } }, [phase, onStep]);
  const pick = useCallback((id: string) => { toTop(); onPick(id); }, [onPick]);

  // the whole room is operable without a pointer
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey || t?.closest("input, textarea") || document.querySelector(".sheet-root")) return;
      const p = player.current;
      const onControl = t?.tagName === "BUTTON" || t?.tagName === "A";
      switch (e.key) {
        case "Escape": onClose(); break;
        case " ": case "k": if (onControl) return; p?.toggle(); break;
        // the next film sits on the left in this right-to-left layout
        case "ArrowLeft": e.shiftKey ? step(1) : p?.seekBy(-5); break;
        case "ArrowRight": e.shiftKey ? step(-1) : p?.seekBy(5); break;
        case "[": step(-1); break;
        case "]": step(1); break;
        case ",": p?.stepFrame(-1); break;
        case ".": p?.stepFrame(1); break;
        case "m": p?.toggleMute(); break;
        case "l": p?.toggleLoop(); break;
        case "f": void p?.toggleFullscreen(); break;
        default: return;
      }
      e.preventDefault();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [onClose, step]);

  return (
    <div ref={root} className="theater" role="dialog" aria-modal="true" aria-label={film.fullTitle} tabIndex={-1} data-phase={phase} data-entered={entered} data-dir={direction}>
      <div className="theater__veil" />

      <header className="theater__bar">
        <button type="button" className="icon-btn" aria-label="بستن" onClick={onClose}><Icon name="close" /></button>
        <p className="theater__count" aria-live="polite">{film.number}<span> / {FaText.digits(String(catalog.size).padStart(2, "0"))}</span></p>
        <div className="seg theater__seg" role="group" aria-label="رفتن به">
          <button type="button" onClick={() => scroll.current?.scrollTo({ top: 0, behavior: "smooth" })}><Icon name="film" size={18} /><span>فیلم</span></button>
          <button type="button" onClick={() => code.current?.scrollIntoView({ behavior: "smooth", block: "start" })}><Icon name="code" size={18} /><span>کد</span></button>
        </div>
        {catalog.size > 1 && (
          <div className="theater__nav">
            <button type="button" className="icon-btn" aria-label="فیلم قبلی" onClick={() => step(-1)}><Icon name="back" /></button>
            <button type="button" className="icon-btn" aria-label="فیلم بعدی" onClick={() => step(1)}><Icon name="chevron" /></button>
          </div>
        )}
      </header>

      <div className="theater__scroll" ref={scroll}>
        <div className="theater__grid">
          <div className="theater__side">
            <div className="theater__stage" key={film.id}>
              <VideoPlayer film={film} entered={entered} onStep={step} frameRef={setFrame} controllerRef={setPlayer} />
            </div>
            <div className="theater__info" key={`i-${film.id}`}><FilmInfo film={film} /></div>
            {catalog.size > 1 && <div className="theater__rail"><NavRail catalog={catalog} currentId={film.id} onPick={pick} /></div>}
          </div>
          <div className="theater__code" ref={code} key={`c-${film.id}`}><CodePanel film={film} /></div>
        </div>
      </div>
    </div>
  );
}
