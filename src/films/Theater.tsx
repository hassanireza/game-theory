import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { Film, FilmCatalog } from "../../domain/Film";
import { book } from "../../domain/catalog";
import { FlipAnimator, type Box } from "../../films/FlipAnimator";
import type { PlayerController } from "../../films/PlayerController";
import { usePosterTone } from "../../films/usePosterTone";
import { FaText } from "../../lib/numerals";
import { useMedia } from "../../lib/useMedia";
import { Icon } from "../Icon";
import { CodePanel } from "./CodePanel";
import { FilmInfo } from "./FilmInfo";
import { NavRail } from "./NavRail";
import { VideoPlayer } from "./VideoPlayer";

export type TheaterMode = "film" | "code";

export interface TheaterProps {
  catalog: FilmCatalog;
  film: Film;
  phase: "open" | "closing";
  /** -1 previous, 1 next, 0 opened directly: drives the enter animation */
  direction: -1 | 0 | 1;
  /** where the tapped tile sat, for the morph; null when deep-linked */
  origin: Box | null;
  /** film: the video and its details. code: the source, full screen, video stopped */
  mode: TheaterMode;
  onMode(mode: TheaterMode): void;
  onClose(): void;
  onStep(dir: -1 | 1): void;
  onPick(id: string): void;
  /** the exit animation has finished */
  onClosed(): void;
}

/**
 * The viewing room, two modes like an app: Film (the video pinned on top, details scrolling under it) and
 * Code (the source takes the whole screen and the video stops). On a desktop the film and its code sit side by side,
 * and Code widens the viewer to the full width. Nothing scrolls except the one thing you are reading.
 */
export function Theater({ catalog, film, phase, direction, origin, mode, onMode, onClose, onStep, onPick, onClosed }: TheaterProps) {
  const root = useRef<HTMLDivElement>(null);
  const info = useRef<HTMLDivElement>(null);
  const frameEl = useRef<HTMLDivElement | null>(null);
  const player = useRef<PlayerController | null>(null);
  const first = useRef(true);
  const wide = useMedia("(min-width: 1000px)");
  const [entered, setEntered] = useState(false);
  const [quiet, setQuiet] = useState(false); // the person left the film for the code: do not autoplay when they come back
  const [codeSeen, setCodeSeen] = useState(mode === "code");
  const tone = usePosterTone(film.posterUrl);

  const setFrame = useCallback((el: HTMLDivElement | null) => { frameEl.current = el; }, []);
  const setPlayer = useCallback((c: PlayerController | null) => { player.current = c; }, []);

  useEffect(() => {
    document.documentElement.classList.add("has-theater");
    const previous = document.activeElement as HTMLElement | null;
    root.current?.focus({ preventScroll: true });
    return () => { document.documentElement.classList.remove("has-theater"); previous?.focus?.({ preventScroll: true }); };
  }, []);
  useEffect(() => { document.title = `${film.title} · ${book.title}`; }, [film.title]);

  // entering the code stops the video; a different film starts fresh
  useEffect(() => { if (mode === "code") { player.current?.pause(); setQuiet(true); setCodeSeen(true); } }, [mode]);
  useEffect(() => { setQuiet(mode === "code"); }, [film.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // opening morph, once, for the film that was tapped
  useLayoutEffect(() => {
    if (!first.current) return;
    first.current = false;
    const frame = frameEl.current;
    void (async () => {
      if (frame && origin && frame.offsetParent !== null) await FlipAnimator.play(frame, origin, FlipAnimator.box(frame), false);
      else if (root.current) await FlipAnimator.fade(root.current, false);
      setEntered(true);
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // closing morph: back into the tile that represents this film (or a fade when the video is not on screen)
  useEffect(() => {
    if (phase !== "closing") return;
    let off = false;
    player.current?.pause();
    setEntered(false);
    void (async () => {
      const frame = frameEl.current;
      const tile = document.querySelector<HTMLElement>(`[data-film-id="${film.id}"]`);
      if (frame && frame.offsetParent !== null && tile) {
        let target = FlipAnimator.box(tile);
        if (target.y + target.height < 0 || target.y > window.innerHeight) {
          tile.scrollIntoView({ block: "center", behavior: "instant" });
          target = FlipAnimator.box(tile);
        }
        await FlipAnimator.play(frame, target, FlipAnimator.box(frame), true);
      } else if (root.current) await FlipAnimator.fade(root.current, true);
      if (!off) onClosed();
    })();
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const toTop = () => info.current?.scrollTo({ top: 0 });
  const step = useCallback((dir: -1 | 1) => { if (phase === "open") { toTop(); onStep(dir); } }, [phase, onStep]);
  const pick = useCallback((id: string) => { toTop(); onPick(id); }, [onPick]);

  // the whole room is operable without a pointer
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey || t?.closest("input, textarea")) return;
      const p = player.current;
      const onControl = t?.tagName === "BUTTON" || t?.tagName === "A";
      const film = mode === "film";
      switch (e.key) {
        case "Escape": mode === "code" ? onMode("film") : onClose(); break;
        case "c": onMode(mode === "code" ? "film" : "code"); break;
        case "[": step(-1); break;
        case "]": step(1); break;
        // the next film sits on the left in this right-to-left layout
        case "ArrowLeft": if (e.shiftKey) step(1); else if (film) p?.seekBy(-5); else return; break;
        case "ArrowRight": if (e.shiftKey) step(-1); else if (film) p?.seekBy(5); else return; break;
        case " ": case "k": if (!film || onControl) return; p?.toggle(); break;
        case ",": if (!film) return; p?.stepFrame(-1); break;
        case ".": if (!film) return; p?.stepFrame(1); break;
        case "m": if (!film) return; p?.toggleMute(); break;
        case "l": if (!film) return; p?.toggleLoop(); break;
        case "f": if (!film) return; void p?.toggleFullscreen(); break;
        default: return;
      }
      e.preventDefault();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [mode, onClose, onMode, step]);

  return (
    <div ref={root} className="theater" role="dialog" aria-modal="true" aria-label={film.fullTitle} tabIndex={-1}
      data-phase={phase} data-entered={entered} data-dir={direction} data-mode={mode} style={{ "--tone": tone ?? "#000", "--ar": film.aspect } as CSSProperties}>
      <div className="theater__veil" />

      <header className="theater__bar">
        <button type="button" className="icon-btn" aria-label="بستن" onClick={onClose}><Icon name="close" /></button>
        <p className="theater__count" aria-live="polite">{film.number}<span> / {FaText.digits(String(catalog.size).padStart(2, "0"))}</span></p>
        <div className="seg theater__seg" role="group" aria-label="نمایش">
          <button type="button" aria-pressed={mode === "film"} onClick={() => onMode("film")}><Icon name="film" size={18} /><span>فیلم</span></button>
          <button type="button" aria-pressed={mode === "code"} onClick={() => onMode("code")}><Icon name="code" size={18} /><span>کد</span></button>
        </div>
        {catalog.size > 1 && (
          <div className="theater__nav">
            <button type="button" className="icon-btn" aria-label="فیلم قبلی" onClick={() => step(-1)}><Icon name="back" /></button>
            <button type="button" className="icon-btn" aria-label="فیلم بعدی" onClick={() => step(1)}><Icon name="chevron" /></button>
          </div>
        )}
      </header>

      <div className="theater__main">
        <section className="theater__film" aria-hidden={mode === "code"} inert={mode === "code"}>
          <div className="theater__stage" key={film.id}>
            <VideoPlayer film={film} entered={entered} autoplay={entered && mode === "film" && !quiet} onStep={step} frameRef={setFrame} controllerRef={setPlayer} />
          </div>
          <div className="theater__scroll" ref={info}>
            <div className="theater__info" key={`i-${film.id}`}><FilmInfo film={film} /></div>
            {catalog.size > 1 && <div className="theater__rail"><NavRail catalog={catalog} currentId={film.id} onPick={pick} /></div>}
          </div>
        </section>
        <section className="theater__codewrap" aria-hidden={mode === "film" && !wide} inert={mode === "film" && !wide}>
          {(wide || codeSeen) && <CodePanel key={film.id} film={film} />}
        </section>
      </div>
    </div>
  );
}
