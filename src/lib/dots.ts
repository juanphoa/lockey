import { KEY_COUNT } from "@/lib/scales";

export const VB = 300;

export const CENTERS: ReadonlyArray<readonly [number, number]> = [
  [50, 50],
  [150, 50],
  [250, 50],
  [50, 150],
  [150, 150],
  [250, 150],
  [50, 250],
  [150, 250],
  [250, 250],
];

const HIT_R = 42;

export type DrawnPattern = {
  id: string;
  dots: number[];
  key: number;
};

export function hitDot(x: number, y: number): number | null {
  let best = -1;
  let bestD = HIT_R * HIT_R;
  for (let i = 0; i < CENTERS.length; i++) {
    const dx = x - CENTERS[i][0];
    const dy = y - CENTERS[i][1];
    const d = dx * dx + dy * dy;
    if (d <= bestD) {
      best = i;
      bestD = d;
    }
  }
  return best === -1 ? null : best;
}

function midpoint(a: number, b: number): number | null {
  const r1 = Math.floor(a / 3);
  const c1 = a % 3;
  const r2 = Math.floor(b / 3);
  const c2 = b % 3;
  if ((r1 + r2) % 2 !== 0 || (c1 + c2) % 2 !== 0) return null;
  const mid = ((r1 + r2) / 2) * 3 + (c1 + c2) / 2;
  if (mid === a || mid === b) return null;
  return mid;
}

export function extendPattern(seq: number[], hit: number): number[] {
  if (seq.includes(hit)) return seq;
  if (seq.length === 0) return [hit];
  const last = seq[seq.length - 1];
  const mid = midpoint(last, hit);
  const next = seq.slice();
  if (mid != null && !next.includes(mid)) next.push(mid);
  next.push(hit);
  return next;
}

export function isPattern(value: unknown): value is { id: string; dots: number[]; key?: number; tones?: number[] } {
  if (!value || typeof value !== "object") return false;
  const row = value as { id?: unknown; dots?: unknown; key?: unknown; tones?: unknown };
  if (typeof row.id !== "string" || !Array.isArray(row.dots) || row.dots.length === 0) return false;
  const seen = new Set<number>();
  for (const dot of row.dots) {
    if (typeof dot !== "number" || !Number.isInteger(dot) || dot < 0 || dot > 8 || seen.has(dot)) {
      return false;
    }
    seen.add(dot);
  }
  if (row.key != null && (typeof row.key !== "number" || !Number.isInteger(row.key) || row.key < 0)) return false;
  if (row.tones == null) return true;
  if (!Array.isArray(row.tones) || row.tones.length !== row.dots.length) return false;
  return row.tones.every((tone) => typeof tone === "number" && Number.isInteger(tone) && tone >= 0);
}

/** Keep a pattern's color. Older saves stored a tone per dot instead of one key. */
export function normalizePattern(pattern: { id: string; dots: number[]; key?: number; tones?: number[] }): DrawnPattern {
  if (typeof pattern.key === "number") {
    return { id: pattern.id, dots: pattern.dots, key: pattern.key % KEY_COUNT };
  }
  const first = pattern.tones?.[0] ?? 0;
  return { id: pattern.id, dots: pattern.dots, key: Math.floor(first / 5) % KEY_COUNT };
}
