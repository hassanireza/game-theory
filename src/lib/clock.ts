import { FaText } from "./numerals";

/** "1:44" style durations, optionally in Persian digits. */
export class Clock {
  private constructor() {}
  /** Film length: rounded, so 103.96 s reads 1:44 like the film's own description. */
  static duration(seconds: number, fa = true): string { return Clock.format(Math.round(seconds), fa); }
  static format(seconds: number, fa = true): string {
    const s = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
    const text = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    return fa ? FaText.digits(text) : text;
  }
}
