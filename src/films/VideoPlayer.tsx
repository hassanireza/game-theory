import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { Film } from "../../domain/Film";
import { FaText } from "../../lib/numerals";
import { Clock } from "../../lib/clock";
import { useStore } from "../../lib/Store";
import { FrameGestures } from "../../films/FrameGestures";
import { PlayerController } from "../../films/PlayerController";
import { Icon } from "../Icon";
import { Scrubber } from "./Scrubber";

const IDLE_MS = 2800;

function TimeLabel({ controller }: { controller: PlayerController }) {
  const { duration } = useStore(controller);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let id = 0, last = "";
    const loop = () => {
      const text = Clock.format(controller.liveTime, false);
      if (text !== last && ref.current) { last = text; ref.current.textContent = text; }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [controller]);
  return <span className="time"><span ref={ref}>{Clock.format(0, false)}</span><span className="time__sep"> / </span><span>{Clock.duration(duration, false)}</span></span>;
}

interface Props {
  film: Film;
  /** True once the open morph has finished; the controls stay hidden until then. */
  entered: boolean;
  /** Start playing when this becomes true (not when coming back from the code view). */
  autoplay: boolean;
  onStep: (dir: -1 | 1) => void;
  frameRef: (el: HTMLDivElement | null) => void;
  controllerRef: (c: PlayerController | null) => void;
}

/** The frame, the video and a control surface built for thumbs: tap to play, double-tap either side to skip 5 s, flick to change film. */
export function VideoPlayer({ film, entered, autoplay, onStep, frameRef, controllerRef }: Props) {
  const controller = useMemo(() => new PlayerController(film.fps), [film.fps, film.id]);
  const state = useStore(controller);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [idle, setIdle] = useState(false);
  const [flash, setFlash] = useState<"left" | "right" | null>(null);
  const [menu, setMenu] = useState(false);
  const idleTimer = useRef(0);
  const flashTimer = useRef(0);
  const stepRef = useRef(onStep);
  stepRef.current = onStep;

  const setHost = useCallback((el: HTMLDivElement | null) => { hostRef.current = el; frameRef(el); }, [frameRef]);
  const wake = useCallback(() => {
    setIdle(false);
    window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => setIdle(true), IDLE_MS);
  }, []);

  useEffect(() => { controllerRef(controller); return () => controllerRef(null); }, [controller, controllerRef]);

  useEffect(() => {
    const video = videoRef.current, host = hostRef.current;
    if (!video || !host) return;
    controller.attach(video, host);
    const gestures = new FrameGestures(host, {
      onTap: () => { controller.toggle(); wake(); },
      onDoubleTap: (side) => {
        if (side === "center") return;
        controller.seekBy(side === "left" ? -5 : 5);
        setFlash(side);
        window.clearTimeout(flashTimer.current);
        flashTimer.current = window.setTimeout(() => setFlash(null), 520);
        wake();
      },
      onSwipe: (dir) => stepRef.current(dir),
    });
    return () => { gestures.dispose(); controller.detach(); window.clearTimeout(idleTimer.current); window.clearTimeout(flashTimer.current); };
  }, [controller, wake]);

  // start playing as soon as the morph has landed
  useEffect(() => { if (autoplay) { controller.play(); wake(); } }, [autoplay, controller, wake]);

  const showChrome = entered && (!idle || !state.playing);
  return (
    <div className="player" ref={setHost} style={{ "--ar": film.aspect } as CSSProperties} data-chrome={showChrome} data-playing={state.playing} data-fullscreen={state.fullscreen} onPointerMove={wake}>
      <video ref={videoRef} className="player__video" src={film.videoUrl} poster={film.posterUrl} playsInline preload="metadata" loop={state.loop} aria-label={film.fullTitle} />

      {state.failed && (
        <div className="player__fail" role="status"><Icon name="film" size={26} /><span>این فیلم هنوز آنلاین نشده است.</span></div>
      )}
      {state.buffering && <span className="player__spin" aria-label="در حال بارگذاری" role="status" />}
      {flash && (
        <div className={`player__skip player__skip--${flash}`} aria-hidden="true"><Icon name={flash === "left" ? "rewind" : "forward"} size={30} /><span>{FaText.digits(5)} ثانیه</span></div>
      )}

      <button type="button" className="player__center" data-no-gesture aria-label={state.playing ? "توقف" : "پخش"} onClick={() => { controller.toggle(); wake(); }}>
        <Icon name={state.playing ? "pause" : "play"} size={28} filled />
      </button>

      {menu && (
        <div className="player__menu" data-no-gesture role="menu">
          <button type="button" role="menuitem" onClick={() => controller.cycleRate()}><span>سرعت</span><b>{FaText.digits(state.rate)}×</b></button>
          <button type="button" role="menuitemcheckbox" aria-checked={state.loop} onClick={() => controller.toggleLoop()}><span>تکرار</span><b>{state.loop ? "روشن" : "خاموش"}</b></button>
        </div>
      )}

      <div className="player__bar" data-no-gesture>
        <Scrubber controller={controller} />
        <div className="player__row">
          <button type="button" className="pbtn" aria-label={state.playing ? "توقف" : "پخش"} onClick={() => controller.toggle()}><Icon name={state.playing ? "pause" : "play"} size={20} filled /></button>
          <TimeLabel controller={controller} />
          <span className="player__spacer" />
          <button type="button" className="pbtn pbtn--text pbtn--wide" aria-label={`سرعت ${state.rate}`} onClick={() => controller.cycleRate()}>{FaText.digits(state.rate)}×</button>
          <button type="button" className="pbtn pbtn--wide" aria-label="تکرار" aria-pressed={state.loop} onClick={() => controller.toggleLoop()}><Icon name="loop" size={20} /></button>
          <button type="button" className="pbtn pbtn--more" aria-label="گزینه‌های بیشتر" aria-expanded={menu} onClick={() => setMenu((m) => !m)}><Icon name="more" size={20} /></button>
          <button type="button" className="pbtn" aria-label={state.muted ? "پخش صدا" : "بی‌صدا"} onClick={() => controller.toggleMute()}><Icon name={state.muted ? "mute" : "volume"} size={20} /></button>
          <button type="button" className="pbtn" aria-label={state.fullscreen ? "خروج از تمام‌صفحه" : "تمام‌صفحه"} onClick={() => void controller.toggleFullscreen()}><Icon name={state.fullscreen ? "collapse" : "expand"} size={20} /></button>
        </div>
      </div>
    </div>
  );
}
