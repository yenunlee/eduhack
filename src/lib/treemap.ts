/**
 * Squarified treemap (Bruls, Huizing & van Wijk, 2000): splits a rectangle into tiles whose
 * areas are proportional to their values, keeping each tile as close to square as it can.
 * Pure and deterministic; coordinates are in whatever units the rectangle is given in.
 */

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Tile<K> extends Rect {
  key: K;
  value: number;
}

interface Sized<K> {
  key: K;
  value: number;
  area: number;
}

/** The worst aspect ratio in a row of areas laid along a side of this length. */
function worst(areas: number[], side: number): number {
  const s = areas.reduce((a, b) => a + b, 0);
  const max = Math.max(...areas);
  const min = Math.min(...areas);
  return Math.max((side * side * max) / (s * s), (s * s) / (side * side * min));
}

function place<K>(row: Sized<K>[], r: Rect, out: Tile<K>[]): Rect {
  const s = row.reduce((a, b) => a + b.area, 0);
  if (r.w >= r.h) {
    // a column along the left edge
    const w = s / r.h;
    let y = r.y;
    for (const it of row) {
      const h = it.area / w;
      out.push({ key: it.key, value: it.value, x: r.x, y, w, h });
      y += h;
    }
    return { x: r.x + w, y: r.y, w: r.w - w, h: r.h };
  }
  // a row along the top edge
  const h = s / r.w;
  let x = r.x;
  for (const it of row) {
    const w = it.area / h;
    out.push({ key: it.key, value: it.value, x, y: r.y, w, h });
    x += w;
  }
  return { x: r.x, y: r.y + h, w: r.w, h: r.h - h };
}

/** Tiles for the positive values, largest first; zero values get no tile. */
export function squarify<K>(items: { key: K; value: number }[], rect: Rect): Tile<K>[] {
  const positive = items.filter((it) => it.value > 0).sort((a, b) => b.value - a.value);
  const total = positive.reduce((a, b) => a + b.value, 0);
  if (!total || rect.w <= 0 || rect.h <= 0) return [];
  const scale = (rect.w * rect.h) / total;
  const sized = positive.map((it) => ({ ...it, area: it.value * scale }));

  const out: Tile<K>[] = [];
  let r = { ...rect };
  let row: Sized<K>[] = [];
  for (let i = 0; i < sized.length; ) {
    const side = Math.min(r.w, r.h);
    const next = [...row, sized[i]];
    if (!row.length || worst(next.map((x) => x.area), side) <= worst(row.map((x) => x.area), side)) {
      row = next;
      i++;
    } else {
      r = place(row, r, out);
      row = [];
    }
  }
  if (row.length) place(row, r, out);
  return out;
}
