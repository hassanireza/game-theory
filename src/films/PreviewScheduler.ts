export interface PreviewTarget { readonly el: Element; setActive(active: boolean): void }

/**
 * Decides which tile previews may play on touch screens. Only the most visible tiles (at most `limit`)
 * run at once, and only when they are mostly on screen: phones stay cool and data use stays low.
 */
export class PreviewScheduler {
  private readonly ratios = new Map<PreviewTarget, number>();
  private readonly byEl = new Map<Element, PreviewTarget>();
  private readonly active = new Set<PreviewTarget>();
  private readonly observer: IntersectionObserver;

  constructor(private readonly limit = 2, private readonly minRatio = 0.6) {
    this.observer = new IntersectionObserver(this.onEntries, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] });
  }

  register(target: PreviewTarget): () => void {
    this.ratios.set(target, 0);
    this.byEl.set(target.el, target);
    this.observer.observe(target.el);
    return () => {
      this.observer.unobserve(target.el);
      this.ratios.delete(target);
      this.byEl.delete(target.el);
      if (this.active.delete(target)) target.setActive(false);
    };
  }

  dispose(): void {
    this.observer.disconnect();
    for (const t of this.active) t.setActive(false);
    this.active.clear(); this.ratios.clear(); this.byEl.clear();
  }

  private readonly onEntries = (entries: IntersectionObserverEntry[]): void => {
    for (const entry of entries) {
      const target = this.byEl.get(entry.target);
      if (!target) continue;
      // "mostly on screen" two ways: most of the tile is visible, or the tile fills most of the viewport
      // (a tall tile on a phone can never pass the first test), so score by whichever is larger.
      const viewH = entry.rootBounds?.height ?? window.innerHeight;
      const coverage = viewH > 0 ? entry.intersectionRect.height / viewH : 0;
      this.ratios.set(target, entry.isIntersecting ? Math.max(entry.intersectionRatio, Math.min(1, coverage * 1.4)) : 0);
    }
    const next = new Set([...this.ratios.entries()].filter(([, r]) => r >= this.minRatio).sort((a, b) => b[1] - a[1]).slice(0, this.limit).map(([t]) => t));
    for (const t of [...this.active]) if (!next.has(t)) { this.active.delete(t); t.setActive(false); }
    for (const t of next) if (!this.active.has(t)) { this.active.add(t); t.setActive(true); }
  };
}
