import { useEffect, useRef } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { Clock } from "../../lib/clock";
import { useStore } from "../../lib/Store";
import type { PlayerController } from "../../films/PlayerController";

/** Seek bar. Fill and thumb follow the live playhead every frame without re-rendering React. */
export function Scrubber({ controller }: { controller: PlayerController }) {
  const state = useStore(controller);
  const trackRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  useEffect(() => {
    let id = 0;
    const loop = () => {
      const track = trackRef.current;
      const { duration } = controller.getSnapshot();
      if (track && duration) track.style.setProperty("--p", Math.min(1, Math.max(0, controller.liveTime / duration)).toFixed(5));
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [controller]);

  const fractionAt = (e: PointerEvent): number => {
    const r = trackRef.current?.getBoundingClientRect();
    return r ? Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) : 0;
  };
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragging.current = true;
    controller.beginScrub();
    controller.scrubTo(fractionAt(e));
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => { if (dragging.current) controller.scrubTo(fractionAt(e)); };
  const onUp = () => { if (!dragging.current) return; dragging.current = false; controller.endScrub(); };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Home") controller.seekTo(0);
    else if (e.key === "End") controller.seekTo(state.duration);
    else if (e.key === "ArrowLeft") controller.seekBy(-5);
    else if (e.key === "ArrowRight") controller.seekBy(5);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };

  const buffered = state.duration ? (state.buffered / state.duration) * 100 : 0;
  return (
    <div className="scrub-bar" role="slider" tabIndex={0} aria-label="جست‌وجو در فیلم" aria-valuemin={0} aria-valuemax={Math.round(state.duration)} aria-valuenow={Math.round(state.time)}
      aria-valuetext={`${Clock.format(state.time)} از ${Clock.format(state.duration)}`}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onKeyDown={onKey} data-no-gesture>
      <div className="scrub-bar__track" ref={trackRef}>
        <div className="scrub-bar__buffer" style={{ width: `${buffered}%` }} />
        <div className="scrub-bar__fill" />
        <span className="scrub-bar__thumb" />
      </div>
    </div>
  );
}
