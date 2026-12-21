/** Read-only facts about the device. */
export class Env {
  private constructor() {}
  static get reducedMotion(): boolean { return matchMedia("(prefers-reduced-motion: reduce)").matches; }
  /** True for a mouse or trackpad, false for touch-first devices. */
  static get hoverCapable(): boolean { return matchMedia("(hover: hover) and (pointer: fine)").matches; }
  static get saveData(): boolean {
    return Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
  }
}
