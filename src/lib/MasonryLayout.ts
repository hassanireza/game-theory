export interface MasonryItem {
  id: string;
  /** width / height of the tile */
  ratio: number;
}

export interface Placement { x: number; y: number; width: number; height: number }
export interface MasonryResult { placements: Map<string, Placement>; columns: number; height: number }

/**
 * Pure column packing: each tile goes to the shortest column, so mixed tile ratios interlock.
 * Heights come from ratios alone, so the layout is known before any image has loaded (no reflow jank).
 * `rtl` fills columns from the right edge, matching the Farsi reading direction.
 */
export class MasonryLayout {
  private constructor() {}

  static columnsFor(width: number): number { return width < 640 ? 2 : width < 980 ? 3 : 4; }
  static gapFor(width: number): number { return width < 640 ? 8 : width < 980 ? 12 : 16; }

  static compute(items: readonly MasonryItem[], width: number, rtl = true): MasonryResult {
    const columns = MasonryLayout.columnsFor(width);
    const gap = MasonryLayout.gapFor(width);
    const colWidth = (width - gap * (columns - 1)) / columns;
    const heights = new Array<number>(columns).fill(0);
    const placements = new Map<string, Placement>();

    for (const item of items) {
      let col = 0;
      for (let c = 1; c < columns; c++) if (heights[c] < heights[col] - 0.5) col = c;
      const h = colWidth / item.ratio;
      const x = col * (colWidth + gap);
      placements.set(item.id, { x: rtl ? width - x - colWidth : x, y: heights[col], width: colWidth, height: h });
      heights[col] += h + gap;
    }
    return { placements, columns, height: items.length ? Math.max(0, Math.max(...heights) - gap) : 0 };
  }
}
