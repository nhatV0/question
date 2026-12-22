// Lưới ô của trò Thế giới hậu tận thế. Máy chủ dùng để kiểm luật, máy học sinh dùng để tô sáng ô bấm được.
import type { BuildId } from "./config";

/** Ô không có trong bảng là biển. Lõi thành là CORE + cấp. */
export const K = { land: 1, broken: 2, dock: 3, store: 4, wall: 5, wild: 6, wildRuin: 7, ruin: 8, core: 10 } as const;
export type Cell = [owner: number, kind: number];
export type Cells = Map<string, Cell>;
export type Tool = "land" | BuildId;
export type Spot = [x: number, y: number];
export const key = (x: number, y: number) => `${x},${y}`;
export const parse = (k: string) => k.split(",").map(Number) as Spot;
export const NEAR: readonly Spot[] = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const NEAR2: readonly Spot[] = [...NEAR, [2, 0], [0, 2], [-2, 0], [0, -2], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const inside = (x: number, y: number, R: number) => Math.abs(x) <= R && Math.abs(y) <= R;
export const isCoast = (c: Cells, x: number, y: number) => NEAR.some(([a, b]) => !c.has(key(x + a, y + b)));
export const isWalled = (c: Cells, x: number, y: number, team: number) => {
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const o = c.get(key(x + a, y + b));
    if (o && o[0] === team && o[1] === K.wall) return true;
  }
  return false;
};

/** Mọi ô mà đội này được dùng công cụ `tool`. Thợ đất thì gồm cả ô hư cần sửa. */
export function spots(c: Cells, R: number, team: number, tool: Tool, reach: number): Spot[] {
  const out: Spot[] = [];
  const seen = new Set<string>();
  for (const [k, [owner, kind]] of c) {
    if (owner !== team) continue;
    const [x, y] = parse(k);
    if (tool === "citadel") { if (kind >= K.core) out.push([x, y]); continue; }
    if (tool !== "land") { if (kind === K.land && (tool !== "dock" || isCoast(c, x, y))) out.push([x, y]); continue; }
    if (kind === K.broken) out.push([x, y]);
    for (const [a, b] of reach > 1 ? NEAR2 : NEAR) {
      const n = key(x + a, y + b);
      if (seen.has(n) || c.has(n) || !inside(x + a, y + b, R)) continue;
      seen.add(n);
      out.push([x + a, y + b]);
    }
  }
  return out;
}

/** Chọn giúp: sửa ô hư trước, rồi nối đảo hoang, rồi lấp cho đảo tròn đều. */
export function bestSpot(c: Cells, R: number, team: number, tool: Tool, reach: number): Spot | null {
  const all = spots(c, R, team, tool, reach);
  if (!all.length) return null;
  const home = [...c].find(([, v]) => v[0] === team && v[1] >= K.core);
  const [hx, hy] = home ? parse(home[0]) : [0, 0];
  const value = ([x, y]: Spot) => {
    const far = Math.hypot(x - hx, y - hy);
    if (tool === "wall") { // chỗ che được nhiều ô ven biển nhất
      let n = 0;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const o = c.get(key(x + a, y + b));
        if (o?.[0] === team && o[1] < K.core && isCoast(c, x + a, y + b) && !isWalled(c, x + a, y + b, team)) n++;
      }
      return n * 10 - far;
    }
    if (tool !== "land") return -far;
    if (c.has(key(x, y))) return 1000 - far;
    let own = 0, wild = 0;
    for (const [a, b] of NEAR) { const o = c.get(key(x + a, y + b)); if (o?.[0] === team) own++; else if (o && o[0] === 0) wild++; }
    return wild * 100 + own * 1.5 - far;
  };
  return all.reduce((a, b) => (value(b) > value(a) ? b : a));
}
