import { Env } from "./env";

export interface Box { x: number; y: number; width: number; height: number }

const EASE = "cubic-bezier(0.22, 0.8, 0.28, 1)";

/**
 * Morphs an element between its own box and another box on the page. The element is scaled uniformly
 * (so pixels never stretch) and cropped with a clip-path to the other box's proportions: that is how a
 * cropped masonry tile opens into an uncropped video frame, and back.
 */
export class FlipAnimator {
  private constructor() {}

  static box(el: Element): Box {
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, width: r.width, height: r.height };
  }

  /** Keyframe state that makes `el` (at box `to`) look like it sits in box `from`. */
  static pose(from: Box, to: Box): { transform: string; clipPath: string } {
    const s = Math.max(from.width / to.width, from.height / to.height);
    const insetX = Math.max(0, (to.width - from.width / s) / 2);
    const insetY = Math.max(0, (to.height - from.height / s) / 2);
    const dx = from.x + from.width / 2 - (to.x + to.width / 2);
    const dy = from.y + from.height / 2 - (to.y + to.height / 2);
    return { transform: `translate(${dx}px, ${dy}px) scale(${s})`, clipPath: `inset(${insetY}px ${insetX}px)` };
  }

  static async play(el: HTMLElement, from: Box, to: Box, reverse: boolean, duration = 560): Promise<void> {
    if (Env.reducedMotion) return;
    const a = FlipAnimator.pose(from, to);
    const rest = { transform: "none", clipPath: "inset(0px 0px)" };
    const anim = el.animate(reverse ? [rest, a] : [a, rest], { duration, easing: EASE, fill: "both" });
    try { await anim.finished; } catch { return; }
    if (!reverse) anim.cancel();
  }

  /** Fallback when there is no tile to morph from or to. */
  static async fade(el: HTMLElement, reverse: boolean, duration = 320): Promise<void> {
    if (Env.reducedMotion) return;
    const hidden = { opacity: 0, transform: "scale(0.97)" };
    const shown = { opacity: 1, transform: "none" };
    const anim = el.animate(reverse ? [shown, hidden] : [hidden, shown], { duration, easing: EASE, fill: "both" });
    try { await anim.finished; } catch { return; }
    if (!reverse) anim.cancel();
  }
}
