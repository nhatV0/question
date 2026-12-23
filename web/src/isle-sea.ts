// Bản đồ biển đảo vẽ bằng Canvas, dùng chung cho màn hình chiếu và máy học sinh.
// Lớp đất chỉ vẽ lại khi có ô đổi; mỗi khung hình chỉ thêm thuyền, hoa lá, tuyết và ô đang sáng.
import type { Season } from "../../src/config";
import { K, key, parse, type Cell, type Spot } from "../../src/isle-map";
import type { IsleMap, IsleWorld } from "../../src/protocol";
import { dataUrl } from "./art";
import { citadelH, citadelSVG, dockSVG, ruinSVG, SEASON_LOOK, storeSVG, treeSVG } from "./brand/isle";
import { boatSVG } from "./brand/lake";
import { wallSVG } from "./brand/map";
import { C, shade } from "./brand/style";

const HW = 64, HH = 32, SKIRT = 22;
const still = matchMedia("(prefers-reduced-motion: reduce)");
const iso = (x: number, y: number): Spot => [(x - y) * HW, (x + y) * HH];
const hash = (x: number, y: number) => ((Math.imul(x + 97, 73856093) ^ Math.imul(y + 61, 19349663)) >>> 0) % 97;

const images = new Map<string, HTMLImageElement>();
let loaded = 0; // có hình vừa tải xong thì vẽ lại
function sprite(name: string, make: () => string): HTMLImageElement | null {
  let im = images.get(name);
  if (!im) { im = new Image(); im.onload = () => { loaded++; }; im.src = dataUrl(make()); images.set(name, im); }
  return im.complete && im.naturalWidth ? im : null;
}

/** Bản sao bản đồ trên máy này: nhận cả bản đồ một lần rồi vá từng ô. */
export class Sea {
  R = 7; cells = new Map<string, Cell>(); season: Season = "spring"; gale = false; version = 0;
  homes = new Map<number, IsleMap["homes"][number]>();
  /** Ô vừa mọc lên, để vẽ hiệu ứng nảy. */
  fresh = new Map<string, number>();
  load(m: IsleMap) {
    this.R = m.R; this.cells.clear(); this.fresh.clear();
    this.homes = new Map(m.homes.map((h) => [h.id, h]));
    this.patch(m.cells, false);
  }
  update(w: IsleWorld) {
    if (w.R !== this.R || w.season !== this.season) this.version++;
    this.R = w.R; this.season = w.season; this.gale = w.gale !== null;
    if (w.d.length) this.patch(w.d, true);
  }
  private patch(d: number[], pop: boolean) {
    for (let i = 0; i < d.length; i += 4) {
      const k = key(d[i], d[i + 1]), old = this.cells.get(k);
      if (!d[i + 3]) { this.cells.delete(k); continue; }
      if (old && old[0] === d[i + 2] && old[1] === d[i + 3]) continue;
      this.cells.set(k, [d[i + 2], d[i + 3]]);
      if (pop) this.fresh.set(k, performance.now());
    }
    this.version++;
  }
}

type Opts = { /** Chỉ nhìn đảo này; bỏ trống thì nhìn cả bản đồ. */ isle?: number; labels?: boolean; onPick?: (s: Spot) => void; /** Bấm vào bản đồ lúc không có ô nào sáng. */ onTap?: () => void };
export class SeaView {
  private g: CanvasRenderingContext2D;
  private land = document.createElement("canvas");
  private drawn = ""; private last = 0; private raf = 0;
  private cam = { x: 0, y: 0, k: 1 };
  private pan: Spot = [0, 0];
  private motes = Array.from({ length: 46 }, () => [Math.random(), Math.random(), 0.5 + Math.random()]);
  private boats: { x: number; y: number; color: string }[] = [];
  private lit: Spot[] = [];
  private box: HTMLCanvasElement; private sea: Sea; private o: Opts;
  constructor(box: HTMLCanvasElement, sea: Sea, o: Opts = {}) {
    this.box = box; this.sea = sea; this.o = o;
    this.g = box.getContext("2d")!;
    if (o.onPick) this.listen();
    const loop = (t: number) => {
      this.raf = requestAnimationFrame(loop);
      if (t - this.last < 40 || !box.clientWidth || (still.matches && t - this.last < 300)) return;
      this.last = t;
      this.frame(t);
    };
    this.raf = requestAnimationFrame(loop);
  }
  destroy() { cancelAnimationFrame(this.raf); }
  light(spots: Spot[]) { this.lit = spots; }

  private listen() {
    let from: Spot | null = null, start: Spot = [0, 0], moved = false;
    const b = this.box;
    b.onpointerdown = (e) => { from = [e.clientX, e.clientY]; start = [...this.pan]; moved = false; b.setPointerCapture(e.pointerId); };
    b.onpointermove = (e) => {
      if (!from) return;
      const dx = e.clientX - from[0], dy = e.clientY - from[1];
      if (!moved && Math.hypot(dx, dy) < 9) return;
      moved = true;
      const lim = (v: number, m: number) => Math.max(-m, Math.min(m, v));
      this.pan = [lim(start[0] + dx, b.clientWidth), lim(start[1] + dy, b.clientHeight)];
    };
    b.onpointercancel = () => { from = null; };
    b.onpointerup = (e) => {
      if (from && !moved) {
        const r = b.getBoundingClientRect(), { x, y, k } = this.cam;
        const wx = (e.clientX - r.left - x) / k, wy = (e.clientY - r.top - y) / k;
        // Bấm lệch một chút vẫn trúng ô sáng gần nhất, vì ô trên điện thoại khá nhỏ.
        const far = (s: Spot) => { const [a, c] = iso(...s); return Math.hypot(a - wx, (c - wy) * 2); };
        const best = this.lit.reduce<Spot | null>((m, s) => (!m || far(s) < far(m) ? s : m), null);
        if (best && far(best) < Math.max(80, 30 / k)) this.o.onPick!(best);
        else if (!this.lit.length) this.o.onTap?.();
      }
      from = null;
    };
  }

  private aim(w: number, h: number) {
    const { R, cells } = this.sea;
    let x0 = -(2 * R + 1) * HW, x1 = -x0, y0 = -(2 * R + 1) * HH - 60, y1 = (2 * R + 1) * HH + 50;
    if (this.o.isle !== undefined) {
      x0 = y0 = Infinity; x1 = y1 = -Infinity;
      for (const [k, [owner]] of cells) if (owner === this.o.isle) { const [a, b] = iso(...parse(k)); x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); }
      if (x0 > x1) x0 = x1 = y0 = y1 = 0;
      x0 -= 150; x1 += 150; y0 -= 130; y1 += 80;
    }
    let k = Math.min(w / (x1 - x0), h / (y1 - y0));
    if (this.o.isle !== undefined) k = Math.min(1.1, Math.max(0.3, k));
    this.cam = { k, x: w / 2 - ((x0 + x1) / 2) * k + this.pan[0], y: h / 2 - ((y0 + y1) / 2) * k + this.pan[1] };
  }

  private frame(t: number) {
    const dpr = Math.min(2, devicePixelRatio || 1), w = this.box.clientWidth, h = this.box.clientHeight;
    const W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (this.box.width !== W || this.box.height !== H) { this.box.width = this.land.width = W; this.box.height = this.land.height = H; this.drawn = ""; }
    for (const [k, at] of this.sea.fresh) if (performance.now() - at > 900) this.sea.fresh.delete(k);
    const mark = `${this.sea.version} ${loaded} ${this.pan}`;
    if (mark !== this.drawn || this.sea.fresh.size) {
      this.aim(w, h);
      const g = this.land.getContext("2d")!;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      this.paintLand(g, w, h);
      this.drawn = this.sea.fresh.size ? "" : mark;
    }
    const g = this.g, { x, y, k } = this.cam;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, H);
    g.drawImage(this.land, 0, 0);
    g.setTransform(dpr * k, 0, 0, dpr * k, dpr * x, dpr * y);
    const calm = still.matches;
    this.boats.forEach((b, i) => {
      const im = sprite(`boat${b.color}`, () => boatSVG(b.color, { outfit: "angler" }));
      if (im) { const bw = 120, bh = (bw * im.naturalHeight) / im.naturalWidth; g.drawImage(im, b.x - bw / 2, b.y - bh * 0.72 + (calm ? 0 : Math.sin(t / 700 + i * 2) * 4), bw, bh); }
    });
    if (this.lit.length) {
      g.globalAlpha = calm ? 0.75 : 0.55 + 0.3 * Math.sin(t / 260);
      g.fillStyle = C.amberL; g.strokeStyle = C.cream; g.lineWidth = 6;
      for (const s of this.lit) { this.diamond(g, ...iso(...s), 0.8); g.fill(); g.stroke(); }
      g.globalAlpha = 1;
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.o.labels) this.names(g, h);
    if (!calm) this.weather(g, w, h, t);
  }

  private diamond(g: CanvasRenderingContext2D, x: number, y: number, s = 1) {
    g.beginPath(); g.moveTo(x, y - HH * s); g.lineTo(x + HW * s, y); g.lineTo(x, y + HH * s); g.lineTo(x - HW * s, y); g.closePath();
  }

  private paintLand(g: CanvasRenderingContext2D, w: number, h: number) {
    const { R, cells, season, homes, fresh } = this.sea, look = SEASON_LOOK[season], { x: cx, y: cy, k } = this.cam;
    g.translate(cx, cy); g.scale(k, k);
    g.lineJoin = g.lineCap = "round";
    // Mặt biển là một tấm hình thoi có vách, như một mảnh thế giới còn sót lại.
    const rx = (2 * R + 1) * HW, ry = (2 * R + 1) * HH;
    g.beginPath(); g.moveTo(-rx, 0); g.lineTo(0, ry); g.lineTo(rx, 0); g.lineTo(rx, 44); g.lineTo(0, ry + 44); g.lineTo(-rx, 44); g.closePath();
    g.fillStyle = look.deep; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 10; g.stroke();
    g.beginPath(); g.moveTo(0, -ry); g.lineTo(rx, 0); g.lineTo(0, ry); g.lineTo(-rx, 0); g.closePath();
    g.fillStyle = look.sea; g.fill(); g.stroke();
    const seen = (x: number, y: number) => { const a = x * k + cx, b = y * k + cy; return a > -90 && a < w + 90 && b > -20 && b < h + 160; };
    g.strokeStyle = look.wave;
    for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) {
      const v = hash(x, y), [a, b] = iso(x, y);
      if (cells.has(key(x, y)) || !seen(a, b)) continue;
      if (season === "winter") { if (v % 3) { g.lineWidth = 3; g.globalAlpha = 0.5; this.diamond(g, a, b, 0.86); g.fillStyle = C.cream; g.fill(); g.globalAlpha = 1; } }
      else if (v % 5 === 0) { g.lineWidth = 5; g.beginPath(); g.moveTo(a - 24, b); g.quadraticCurveTo(a - 12, b - 9, a, b); g.quadraticCurveTo(a + 12, b + 9, a + 24, b); g.stroke(); }
    }
    const moored = new Map<number, { x: number; y: number; color: string }>();
    const order = [...cells].map(([id, c]) => ({ id, c, at: parse(id) })).sort((p, q) => p.at[0] + p.at[1] - q.at[0] - q.at[1] || p.at[0] - q.at[0]);
    const now = performance.now();
    for (const pass of [0, 1]) for (const { id, c: [owner, kind], at: [x, y] } of order) {
      const [a, b0] = iso(x, y);
      if (!seen(a, b0)) continue;
      const born = fresh.get(id), p = born === undefined ? 1 : Math.min(1, (now - born) / 420), b = b0 + (1 - p) * 26 * (pass ? 0 : 1);
      const color = homes.get(owner)?.color ?? C.steel;
      if (pass === 0) {
        this.ground(g, x, y, a, b, owner, kind, color);
        // Thuyền của đảo neo ở chỗ nước trống gần người xem nhất.
        if (owner && ![[1, 1], [2, 1], [1, 2], [2, 2], [3, 3]].some(([i, j]) => cells.has(key(x + i, y + j)))) moored.set(owner, { x: a, y: b0 + 2 * HH + 14, color });
        continue;
      }
      const pop = born === undefined ? 1 : p < 0.7 ? (p / 0.7) * 1.15 : 1.15 - ((p - 0.7) / 0.3) * 0.15;
      this.building(g, x, y, a, b, kind, color, season, pop);
    }
    this.boats = [...moored.values()];
  }

  private ground(g: CanvasRenderingContext2D, x: number, y: number, a: number, b: number, owner: number, kind: number, color: string) {
    const { cells, season } = this.sea, look = SEASON_LOOK[season];
    const same = (i: number, j: number) => cells.get(key(x + i, y + j))?.[0] === owner;
    const wall = (s: 1 | -1, fill: string) => {
      g.beginPath(); g.moveTo(a + s * HW, b); g.lineTo(a, b + HH); g.lineTo(a, b + HH + SKIRT); g.lineTo(a + s * HW, b + SKIRT); g.closePath();
      g.fillStyle = fill; g.fill();
      g.strokeStyle = C.ink; g.lineWidth = 6; g.stroke();
    };
    if (!same(0, 1)) wall(-1, owner ? shade(color, -0.12) : C.steel);
    if (!same(1, 0)) wall(1, owner ? shade(color, -0.4) : C.steelD);
    this.diamond(g, a, b);
    g.fillStyle = kind === K.broken ? C.mud : owner ? (hash(x, y) % 2 ? look.land : shade(look.land, -0.05)) : look.landD;
    g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = 2; g.stroke();
    if (kind === K.broken) {
      g.beginPath(); g.ellipse(a - 4, b + 2, 30, 13, 0, 0, 7); g.fillStyle = look.sea; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 4; g.stroke();
      g.beginPath(); g.moveTo(a + 14, b - 14); g.lineTo(a + 34, b + 4); g.moveTo(a - 38, b - 4); g.lineTo(a - 20, b - 14); g.stroke();
    }
    // Bờ đảo viền màu đội, thấy rõ cả khi đất hai đội chạm nhau.
    const edges: [number, number, number, number, number, number][] = [[-1, 0, -HW, 0, 0, -HH], [0, -1, 0, -HH, HW, 0], [1, 0, HW, 0, 0, HH], [0, 1, 0, HH, -HW, 0]];
    for (const [i, j, x1, y1, x2, y2] of edges) if (!same(i, j)) {
      for (const [c, lw] of [[C.ink, 13], [owner ? color : C.steelL, 6]] as const) { g.beginPath(); g.moveTo(a + x1, b + y1); g.lineTo(a + x2, b + y2); g.strokeStyle = c; g.lineWidth = lw; g.stroke(); }
    }
  }

  private building(g: CanvasRenderingContext2D, x: number, y: number, a: number, b: number, kind: number, color: string, season: Season, pop: number) {
    const put = (name: string, make: () => string, w: number, foot: number) => {
      const im = sprite(name, make);
      if (!im) return;
      const h = (w * im.naturalHeight) / im.naturalWidth;
      g.drawImage(im, a - (w * pop) / 2, b + foot - h * pop, w * pop, h * pop);
    };
    if (kind >= K.core) { const level = kind - K.core; put(`thanh${color}${level}`, () => citadelSVG(color, level), 180 + level * 14, 36); }
    else if (kind === K.dock) put("ben", () => dockSVG, 104, 24);
    else if (kind === K.store) put("kho", () => storeSVG, 92, 22);
    else if (kind === K.wall) put("tuong", () => wallSVG, 104, 24);
    else if (kind === K.ruin || kind === K.wildRuin) put("phetich", () => ruinSVG, 104, 24);
    else if (kind !== K.broken && hash(x, y) % 6 === 0) put(`cay${season}`, () => treeSVG(season), 60, 12);
    else if (kind !== K.broken && hash(x, y) % 4 === 1) {
      g.strokeStyle = SEASON_LOOK[season].landD; g.lineWidth = 5;
      g.beginPath(); for (const [i, j] of [[-22, 2], [8, -8], [14, 12]]) { g.moveTo(a + i - 6, b + j - 8); g.lineTo(a + i, b + j); g.lineTo(a + i + 6, b + j - 9); } g.stroke();
    }
  }

  private names(g: CanvasRenderingContext2D, h: number) {
    const { homes, cells } = this.sea, { x, y, k } = this.cam, many = homes.size > 4;
    const size = many ? Math.max(9, h * 0.014) : h * 0.026;
    g.font = `600 ${size}px "Lexend Variable", sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    const tops = new Map<number, number>(); // mép sau của từng đảo, để bảng tên không che nhà cửa
    for (const [id, [owner, kind]] of cells) { const [a, b] = parse(id); tops.set(owner, Math.min(tops.get(owner) ?? Infinity, (a + b) * HH - (kind >= K.core ? (180 * citadelH(kind - K.core)) / 280 : 50))); }
    for (const m of homes.values()) {
      const back = tops.get(m.id);
      if (back === undefined) continue;
      const tx = iso(m.x, m.y)[0] * k + x, ty = Math.max(size, back * k + y - size * 0.7), tw = g.measureText(m.name).width + size * 1.9;
      g.beginPath(); g.roundRect(tx - tw / 2, ty - size * 0.85, tw, size * 1.7, size * 0.4);
      g.fillStyle = C.cream; g.fill(); g.strokeStyle = C.ink; g.lineWidth = many ? 2 : 3; g.stroke();
      g.fillStyle = m.color; g.fillRect(tx - tw / 2 + size * 0.35, ty - size * 0.35, size * 0.7, size * 0.7);
      g.fillStyle = C.ink; g.fillText(m.name, tx + size * 0.5, ty);
    }
  }

  private weather(g: CanvasRenderingContext2D, w: number, h: number, t: number) {
    const { season, gale } = this.sea, s = t / 1000;
    if (season === "summer" && !gale) return;
    const size = Math.max(2.5, h * 0.006);
    g.fillStyle = season === "winter" ? C.cream : season === "autumn" ? C.rustL : "#f0a79b";
    g.strokeStyle = C.cream; g.lineWidth = 2; g.globalAlpha = 0.85;
    const n = Math.min(this.motes.length, Math.round(w / 14));
    for (let i = 0; i < n; i++) {
      const [mx, my, v] = this.motes[i];
      if (gale) { const a = ((mx + s * 0.5 * v) % 1.1) * w, b = ((my + s * 1.3 * v) % 1) * h; g.beginPath(); g.moveTo(a, b); g.lineTo(a + 7, b + 20); g.stroke(); continue; }
      const a = (((mx + s * 0.02 * v + Math.sin(s * v + i) * 0.012) % 1) + 1) % 1 * w, b = ((my + s * 0.06 * v) % 1) * h;
      g.beginPath();
      if (season === "winter") g.arc(a, b, size * v * 0.8, 0, 7); else g.ellipse(a, b, size * v * 1.3, size * v * 0.7, s * v + i, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  }
}
