// Vẽ đường đua lên canvas: nền cuộn nhiều lớp, xe, hiệu ứng. Chỉ đọc dữ liệu máy chủ gửi, không quyết định luật.
import type { RouteId } from "../../src/config";
import type { GameEvent } from "../../src/engine";
import type { CarView, World } from "../../src/protocol";
import { crateSVG, dataUrl, engineTier, gateSVG, INK, mineSVG, puddleSVG, signSVG, TANK, tankSVG, wheelIcon } from "./art";

type Scene = RouteId | "desert";
const TILE = 1600, VH = 760, HORIZON = 400;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

const images = new Map<string, HTMLImageElement>();
function img(key: string, make: () => string): HTMLImageElement {
  let i = images.get(key);
  if (!i) { i = new Image(); i.src = dataUrl(make()); images.set(key, i); }
  return i;
}
const ready = (i: HTMLImageElement) => i.complete && i.naturalWidth > 0;

function seeded(n: number) {
  return () => { n = (n + 0x6d2b79f5) | 0; let x = Math.imul(n ^ (n >>> 15), n | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}

// ---- Nền ----
const LOOK: Record<Scene, { sky: [string, string, string]; sun: string; far: string; far2: string; mid: string; mid2: string; ground: string; road: string; road2: string }> = {
  desert: { sky: ["#e2683c", "#f3a45a", "#fbdc9a"], sun: "#fff0c2", far: "#c9673f", far2: "#dd8a55", mid: "#8a4527", mid2: "#a8582f", ground: "#e0a75f", road: "#b98654", road2: "#a57344" },
  highway: { sky: ["#4f7f8c", "#a5b99e", "#f1d9a0"], sun: "#fff6d8", far: "#7a8f86", far2: "#9aaa95", mid: "#5d5750", mid2: "#766e64", ground: "#c9a36c", road: "#77706a", road2: "#665f59" },
  canyon: { sky: ["#c4472f", "#ea8246", "#fcc77a"], sun: "#ffe3a1", far: "#a63f28", far2: "#c2593a", mid: "#7c2f1e", mid2: "#96402a", ground: "#d98d4e", road: "#c07a45", road2: "#a96638" },
  city: { sky: ["#54436b", "#b0657a", "#f3b184"], sun: "#ffe0b8", far: "#6d5273", far2: "#8a6582", mid: "#43344c", mid2: "#574460", ground: "#b58a6d", road: "#7d6a68", road2: "#6b5958" },
};
type Tiles = { sky: HTMLCanvasElement; far: HTMLCanvasElement; mid: HTMLCanvasElement; road: HTMLCanvasElement; front: HTMLCanvasElement };
const tiles = new Map<Scene, Tiles>();

function layer(h: number, draw: (c: CanvasRenderingContext2D) => void, w = TILE) {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const c = cv.getContext("2d")!;
  c.lineJoin = c.lineCap = "round";
  c.strokeStyle = INK;
  draw(c);
  return cv;
}
/** Vẽ hình ba lần lệch nhau một ô để mép trái và phải khớp liền. */
function wrap(c: CanvasRenderingContext2D, f: () => void) {
  for (const dx of [-TILE, 0, TILE]) { c.save(); c.translate(dx, 0); f(); c.restore(); }
}
function poly(c: CanvasRenderingContext2D, p: number[], fill: string, line = 0) {
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.closePath(); c.fillStyle = fill; c.fill();
  if (line) { c.lineWidth = line; c.stroke(); }
}

function build(scene: Scene): Tiles {
  const L = LOOK[scene];
  const r = seeded({ desert: 11, highway: 23, canyon: 37, city: 51 }[scene]);
  const mesa = (c: CanvasRenderingContext2D, x: number, w: number, h: number, base: number, fill: string, top: string, line: number) => wrap(c, () => {
    poly(c, [x, base, x + w * 0.1, base - h * 0.55, x + w * 0.16, base - h * 0.6, x + w * 0.2, base - h, x + w * 0.78, base - h, x + w * 0.83, base - h * 0.62, x + w * 0.9, base - h * 0.56, x + w, base], fill, line);
    poly(c, [x + w * 0.2, base - h, x + w * 0.78, base - h, x + w * 0.8, base - h * 0.84, x + w * 0.62, base - h * 0.8, x + w * 0.44, base - h * 0.86, x + w * 0.19, base - h * 0.8], top);
  });
  const tower = (c: CanvasRenderingContext2D, x: number, w: number, h: number, base: number, fill: string, lit: string, line: number) => wrap(c, () => {
    const cut = h * 0.18;
    poly(c, [x, base, x, base - h + cut, x + w * 0.2, base - h, x + w * 0.38, base - h + cut * 0.7, x + w * 0.6, base - h + cut * 0.2, x + w * 0.75, base - h + cut * 1.2, x + w, base - h + cut * 0.9, x + w, base], fill, line);
    c.fillStyle = lit;
    for (let y = base - h + cut * 1.7; y < base - 30; y += 34) for (let k = 0; k < Math.floor(w / 30); k++) if ((k * 7 + Math.floor(y)) % 5 > 1) c.fillRect(x + 12 + k * 28, y, 14, 18);
  });

  const sky = layer(HORIZON + 60, (c) => {
    const g = c.createLinearGradient(0, 0, 0, HORIZON + 40);
    L.sky.forEach((s, i) => g.addColorStop(i / 2, s));
    c.fillStyle = g; c.fillRect(0, 0, TILE, HORIZON + 60);
    c.fillStyle = L.sun; c.globalAlpha = 0.25; c.beginPath(); c.arc(1130, 210, 120, 0, 7); c.fill();
    c.globalAlpha = 1; c.beginPath(); c.arc(1130, 210, 78, 0, 7); c.fill();
    c.fillStyle = "#fff6e3"; c.globalAlpha = 0.45;
    for (let i = 0; i < 7; i++) { const x = r() * TILE, y = 40 + r() * 190, w = 120 + r() * 200; c.beginPath(); c.roundRect(x, y, w, 14, 7); c.roundRect(x + w * 0.2, y - 12, w * 0.5, 14, 7); c.fill(); }
  });
  const far = layer(320, (c) => {
    for (let i = 0; i < 6; i++) { const x = i * 270 + r() * 80; if (scene === "city") tower(c, x, 90 + r() * 80, 130 + r() * 130, 320, L.far, L.far2, 0); else mesa(c, x, 230 + r() * 170, (scene === "canyon" ? 170 : 90) + r() * 110, 320, L.far, L.far2, 0); }
    if (scene === "city") for (let i = 0; i < 6; i++) tower(c, i * 270 + 140 + r() * 40, 80, 90 + r() * 80, 320, L.far2, L.far, 0);
  });
  const mid = layer(360, (c) => {
    const base = 352;
    if (scene === "canyon") for (let i = 0; i < 5; i++) mesa(c, i * 320 + r() * 40 - 40, 330 + r() * 80, 170 + r() * 150, base, L.mid, L.mid2, 6);
    else if (scene === "city") for (let i = 0; i < 9; i++) tower(c, i * 178 + r() * 40, 100 + r() * 60, 120 + r() * 190, base, i % 2 ? L.mid : L.mid2, "#f3b184", 6);
    else if (scene === "highway") {
      // cầu vượt gãy
      for (let i = 0; i < 5; i++) { const x = i * 320 + 40; wrap(c, () => { poly(c, [x, base, x + 12, 150, x + 62, 150, x + 74, base], L.mid2, 6); poly(c, [x - 26, 150, x - 14, 118, x + 88, 118, x + 100, 150], L.mid, 6); }); }
      wrap(c, () => { poly(c, [0, 84, 560, 84, 590, 100, 566, 108, 588, 120, 0, 120], L.mid2, 6); poly(c, [850, 84, 1600, 84, 1600, 120, 838, 120, 862, 104, 834, 96], L.mid2, 6); c.lineWidth = 5; c.beginPath(); for (let x = 20; x < 540; x += 60) { c.moveTo(x, 84); c.lineTo(x, 62); } for (let x = 880; x < 1590; x += 60) { c.moveTo(x, 84); c.lineTo(x, 62); } c.moveTo(20, 62); c.lineTo(500, 62); c.moveTo(880, 62); c.lineTo(1580, 62); c.moveTo(588, 104); c.quadraticCurveTo(620, 110, 626, 140); c.stroke(); });
    } else {
      for (let i = 0; i < 4; i++) mesa(c, i * 400 + r() * 120, 180 + r() * 90, 60 + r() * 60, base, L.mid2, L.mid, 6);
      for (let i = 0; i < 6; i++) { const x = 90 + i * 262 + r() * 60, h = 90 + r() * 50; wrap(c, () => { // xương rồng
        c.lineWidth = 34; c.strokeStyle = INK; const p = () => { c.beginPath(); c.moveTo(x, base); c.lineTo(x, base - h); c.moveTo(x, base - h * 0.4); c.lineTo(x + 32, base - h * 0.4); c.lineTo(x + 32, base - h * 0.75); c.moveTo(x, base - h * 0.55); c.lineTo(x - 28, base - h * 0.55); c.lineTo(x - 28, base - h * 0.8); c.stroke(); };
        p(); c.lineWidth = 22; c.strokeStyle = "#3f7d5a"; p(); c.strokeStyle = INK; }); }
      wrap(c, () => { // giàn khoan bỏ hoang
        poly(c, [700, base, 742, 110, 762, 110, 804, base, 784, base, 752, 180, 720, base], L.mid, 6); c.lineWidth = 6; c.beginPath(); c.moveTo(718, 270); c.lineTo(786, 270); c.moveTo(730, 200); c.lineTo(774, 200); c.moveTo(708, 310); c.lineTo(786, 270); c.stroke(); poly(c, [690, 118, 850, 92, 856, 108, 696, 136], L.mid2, 6); poly(c, [846, 84, 880, 92, 874, 140, 850, 134], L.mid2, 6); });
    }
  });
  const road = layer(VH - HORIZON, (c) => {
    c.fillStyle = L.ground; c.fillRect(0, 0, TILE, 400);
    c.fillStyle = L.road; c.fillRect(0, 44, TILE, 272);
    c.fillStyle = L.road2; c.fillRect(0, 44, TILE, 16); c.fillRect(0, 300, TILE, 16);
    c.lineWidth = 6; c.beginPath(); c.moveTo(0, 44); c.lineTo(TILE, 44); c.moveTo(0, 316); c.lineTo(TILE, 316); c.stroke();
    c.fillStyle = "#fbe3ad"; c.globalAlpha = 0.75; for (let i = 0; i < 10; i++) if (i % 5 !== 3) c.fillRect(i * 160 + 20, 176, 84, 10);
    c.globalAlpha = 1; c.fillStyle = L.road2;
    for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse(r() * TILE, 74 + r() * 220, 10 + r() * 34, 4 + r() * 7, 0, 0, 7); c.fill(); }
    c.lineWidth = 4; for (let i = 0; i < 7; i++) { let x = 80 + r() * 1400, y = 70 + r() * 200; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) c.lineTo((x += 14 + r() * 18), (y += r() * 22 - 9)); c.globalAlpha = 0.45; c.stroke(); c.globalAlpha = 1; }
  });
  const front = layer(110, (c) => {
    for (let i = 0; i < 6; i++) { const x = i * 266 + r() * 120, w = 60 + r() * 110, h = 24 + r() * 46; wrap(c, () => poly(c, [x, 112, x + w * 0.14, 110 - h * 0.7, x + w * 0.4, 110 - h, x + w * 0.76, 110 - h * 0.76, x + w, 112], L.mid, 6)); }
  });
  return { sky, far, mid, road, front };
}

// ---- Hạt hiệu ứng ----
type Bit = { x: number; y: number; vx: number; vy: number; g: number; r: number; grow: number; life: number; max: number; color: string; line: boolean; band: number };
type Shot = { from: number; to: number; at: number };
type Car = CarView & { rank: number; members?: number };
type Seen = { car: Car; dist: number; spin: number; slot: number; x: number; y: number; k: number; band: number; shake: number; pop: { icon: "crate"; until: number } | null; flash: number };

export type RaceOpts = { /** Xe của em trên máy học sinh: vẽ to hơn, bảng tên màu vàng. */ me?: number; labels?: boolean };

export class Race {
  private c: CanvasRenderingContext2D;
  private world: (World & { cars: Car[]; mines: { id: number; pos: number }[] }) | null = null;
  private seen = new Map<number, Seen>();
  private bits: Bit[] = [];
  private shots: Shot[] = [];
  private scroll = 0;
  private last = 0;
  private raf = 0;
  private storm: number | null = null;
  private quake = 0;
  /** Chiều cao nhìn thấy của khung ảo. */
  private vis = VH;
  private bands: { scene: Scene; cars: Seen[] }[] = [];

  constructor(private cv: HTMLCanvasElement, private o: RaceOpts = {}) {
    this.c = cv.getContext("2d")!;
    const loop = (now: number) => { this.raf = requestAnimationFrame(loop); if (!document.hidden && cv.clientWidth) this.frame(now); };
    this.raf = requestAnimationFrame(loop);
  }
  destroy() { cancelAnimationFrame(this.raf); }

  update(w: World & { cars: Car[]; mines?: { id: number; pos: number }[] }) {
    this.world = { ...w, mines: w.mines ?? [] };
    const ids = new Set(w.cars.map((c) => c.id));
    for (const id of this.seen.keys()) if (!ids.has(id)) this.seen.delete(id);
    for (const car of w.cars) {
      const s = this.seen.get(car.id);
      if (s) s.car = car;
      else this.seen.set(car.id, { car, dist: car.dist, spin: 0, slot: 0, x: 0, y: 0, k: 1, band: 0, shake: 0, pop: null, flash: 0 });
    }
    for (const e of w.ev) this.play(e);
  }

  private play(e: GameEvent) {
    const now = performance.now();
    const to = e.to === undefined ? undefined : this.seen.get(e.to);
    const me = e.team === undefined ? undefined : this.seen.get(e.team);
    if (e.k === "mud" && to) { if (me && me.band === to.band) this.shots.push({ from: e.team!, to: e.to!, at: now }); else this.splat(to); }
    if (e.k === "boom" && to) this.boom(to);
    if (e.k === "block" && to) { to.flash = now; }
    if (me && (e.k === "engine" || e.k === "treads" || e.k === "repair" || e.k === "stormshield" || e.k === "shield")) { me.flash = now; for (let i = 0; i < 14; i++) this.bit(me.x + (Math.random() - 0.5) * 180, me.y - 60, (Math.random() - 0.5) * 120, -140 - Math.random() * 120, 60, 6, -4, 0.9, i % 2 ? "#63d6ca" : "#fff6e3", false, me.band); }
    if (me && e.k === "route" && e.text.includes("tiếp tế")) me.pop = { icon: "crate", until: now + 2600 };
    if (e.k === "end") for (let i = 0; i < 160; i++) this.bit(Math.random() * 1700, -Math.random() * 300, (Math.random() - 0.5) * 80, 120 + Math.random() * 160, 40, 8, 0, 4, ["#e5484d", "#3b8eea", "#f2b92c", "#46a758", "#fff6e3"][i % 5], true);
  }
  private bit(x: number, y: number, vx: number, vy: number, g: number, r: number, grow: number, life: number, color: string, line = false, band = 0) {
    if (this.bits.length < 420) this.bits.push({ x, y, vx, vy, g, r, grow, life, max: life, color, line, band });
  }
  private boom(s: Seen) {
    s.shake = performance.now(); this.quake = performance.now();
    for (let i = 0; i < 26; i++) { const a = Math.random() * 6.3, v = 80 + Math.random() * 320; this.bit(s.x, s.y - 20, Math.cos(a) * v, Math.sin(a) * v - 120, 300, 10 + Math.random() * 16, -10, 0.7, ["#ff7a2f", "#ffd766", "#fff6e3"][i % 3], true, s.band); }
    for (let i = 0; i < 12; i++) this.bit(s.x + (Math.random() - 0.5) * 100, s.y - 40, (Math.random() - 0.5) * 60, -60 - Math.random() * 80, 0, 20, 34, 1.4, "#5f574e", false, s.band);
  }
  private splat(s: Seen) {
    s.shake = performance.now();
    for (let i = 0; i < 24; i++) { const a = -Math.random() * 3.14, v = 80 + Math.random() * 260; this.bit(s.x + 20, s.y - 70, Math.cos(a) * v, Math.sin(a) * v, 520, 7 + Math.random() * 10, -4, 0.9, i % 3 ? "#7a4e2b" : "#a06f42", true, s.band); }
  }

  private frame(now: number) {
    const w = this.world;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const W = this.cv.clientWidth, H = this.cv.clientHeight;
    if (this.cv.width !== Math.round(W * dpr) || this.cv.height !== Math.round(H * dpr)) { this.cv.width = Math.round(W * dpr); this.cv.height = Math.round(H * dpr); }
    const dt = Math.min(0.1, (now - this.last) / 1000 || 0);
    this.last = now;
    if (!w) return;
    const moving = w.phase === "running" && !w.paused;

    const list = [...this.seen.values()];
    for (const s of list) {
      const v = moving ? s.car.speed : 0;
      s.dist += (v * dt) / 60;
      const gap = s.car.dist - s.dist;
      s.dist = Math.abs(gap) > 30 ? s.car.dist : s.dist + gap * Math.min(1, dt * 1.5); // bám nhẹ theo máy chủ
      s.spin += (v * dt) / 14;
    }
    const lead = Math.max(...list.map((s) => s.car.speed), 0);
    this.scroll += moving ? (260 + lead * 2.4) * dt * (calm ? 0.35 : 1) : 0;
    if (w.storm !== null) this.storm = this.storm === null ? w.storm : this.storm + (w.storm - this.storm) * Math.min(1, dt * 2);
    else this.storm = null;

    const scenes = [...new Set(list.map((s) => (s.car.route ?? "desert") as Scene))];
    this.bands = scenes.map((scene) => ({ scene, cars: list.filter((s) => (s.car.route ?? "desert") === scene) }));
    const { c } = this;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const q = calm ? 0 : Math.max(0, 1 - (now - this.quake) / 350) * 7;
    if (q) c.translate((Math.random() - 0.5) * q, (Math.random() - 0.5) * q);
    const bh = H / this.bands.length;
    this.bands.forEach((b, i) => this.band(b.scene, b.cars, i, 0, i * bh, W, bh, now, dt, moving));
    if (this.bands.length > 1) { c.fillStyle = INK; for (let i = 1; i < this.bands.length; i++) c.fillRect(-10, i * bh - 5, W + 20, 10); }
  }

  private band(scene: Scene, cars: Seen[], idx: number, x0: number, y0: number, W: number, H: number, now: number, dt: number, moving: boolean) {
    const { c } = this;
    const w = this.world!;
    // Khung ảo cao VH. Dải thấp thì cắt bớt trời; điện thoại cầm dọc thì phóng nền và kéo dài mặt đường cho kín màn hình.
    const tall = W / H < 0.9;
    const top = W / H > 3 ? 230 : 0;
    const k = tall ? Math.max(W / 760, H / 1240) : H / (VH - top);
    const vw = W / k, vis = (this.vis = H / k + top);
    const hz = tall ? Math.min(500, vis * 0.36) : HORIZON, z = hz / HORIZON, rz = (vis - hz) / (VH - HORIZON);
    const ry = (y: number) => hz + (y - HORIZON) * rz;
    let t = tiles.get(scene);
    if (!t) tiles.set(scene, (t = build(scene)));
    c.save();
    c.beginPath(); c.rect(x0, y0, W, H); c.clip();
    c.translate(x0, y0); c.scale(k, k); c.translate(0, -top);
    const strip = (cv: HTMLCanvasElement, y: number, f: number, sx = 1, sy = sx) => { const tw = TILE * sx, off = -((this.scroll * f) % tw); for (let x = off; x < vw; x += tw) c.drawImage(cv, Math.floor(x), y, tw, cv.height * sy); };
    strip(t.sky, 0, 0.01, z); strip(t.far, hz - 316 * z, 0.06, z); strip(t.mid, hz - 344 * z, 0.3, z); strip(t.road, hz, 1, 1, rz);

    // Vị trí ngang nén bằng tanh: xe dẫn xa tới đâu cũng còn trong màn hình.
    const mean = cars.reduce((a, s) => a + s.dist, 0) / cars.length;
    const at = (d: number) => vw * (0.5 + 0.25 * Math.tanh((d - mean) / 55));
    const n = cars.length;
    const lane = (i: number) => ry(n === 1 ? 640 : 500 + (i * 206) / (n - 1));

    const prop = (key: string, make: () => string, x: number, y: number, pw: number, ph: number) => { const i = img(key, make); if (ready(i)) c.drawImage(i, x - pw / 2, y - ph, pw, ph); };
    if (w.phase !== "ended") {
      if (mean < 12) prop("start", () => gateSVG("start"), at(0) + 130 - Math.max(0, mean) * 90, ry(640), 330, 346);
      if (w.fork && !w.fork.resolved && idx === 0) prop("sign", () => signSVG, vw - 190, ry(520), 170, 204);
    }
    if (w.track - mean < 90) prop("finish", () => gateSVG("finish"), at(w.track), ry(700), 380, 400);
    if (scene === "desert") for (const m of w.mines) prop("mine", () => mineSVG, at(m.pos), ry(712 - (m.id % 3) * 60), 78, 52);

    this.dust(dt, idx, moving, false);
    // Xe sát nhau thì xếp so le theo thứ hạng, để không chồng lên nhau.
    const order = [...cars].sort((a, b) => a.car.rank - b.car.rank);
    cars.forEach((s, i) => {
      s.slot += (((n - 1) / 2 - order.indexOf(s)) * Math.min(150, (vw * 0.42) / n) - s.slot) * Math.min(1, dt * 3);
      s.band = idx; s.k = s.car.id === this.o.me ? (tall ? 0.74 : 0.62) : n > 4 ? 0.42 + i * 0.02 : 0.5 + i * 0.035;
      s.x = at(s.dist) + s.slot; s.y = lane(i);
      this.car(s, now, moving, dt);
    });
    this.fly(idx, now);
    this.dust(0, idx, moving, true);
    if (this.storm !== null && moving) this.fog(at(this.storm), now);
    if (cars.some((s) => s.car.id === this.o.me && s.car.inStorm)) { c.fillStyle = "rgba(142,196,44,.38)"; c.fillRect(0, 0, vw, vis); }
    strip(t.front, vis - 96, 1.35);
    if (this.o.labels) for (const s of cars) this.label(s, vw);
    c.restore();
  }

  private car(s: Seen, now: number, moving: boolean, dt: number) {
    const { c } = this;
    const v = s.car;
    const bob = moving && !calm ? Math.sin(now / 55 + s.car.id) * Math.min(3, v.speed / 60) : 0;
    const sh = Math.max(0, 1 - (now - s.shake) / 500) * 12;
    c.save();
    c.translate(s.x + (sh ? (Math.random() - 0.5) * sh : 0), s.y);
    c.scale(s.k, s.k);
    c.fillStyle = "rgba(42,23,16,.28)"; c.beginPath(); c.ellipse(0, 0, 236, 20, 0, 0, 7); c.fill();
    if (v.slow === "mud") { const p = img("puddle", () => puddleSVG); if (ready(p)) c.drawImage(p, -230, -34, 460, 84); }
    if (v.boost) {
      const f = 0.8 + Math.random() * 0.4;
      for (const [len, wd, col] of [[210, 38, "#ff5a3c"], [150, 26, "#ff9a3c"], [90, 15, "#fff0b0"]] as const) { c.fillStyle = col; c.beginPath(); c.moveTo(-205, -100 - wd); c.quadraticCurveTo(-225 - len * f * 0.6, -100 - wd * 0.6, -215 - len * f, -100); c.quadraticCurveTo(-225 - len * f * 0.6, -100 + wd * 0.6, -205, -100 + wd); c.fill(); }
    }
    const body = img(`tank${v.color}${engineTier(v.engine)}${v.treads}`, () => tankSVG({ color: v.color, engine: v.engine, treads: v.treads }, false));
    if (ready(body)) c.drawImage(body, -TANK.w / 2, -TANK.ground + bob, TANK.w, TANK.h);
    for (const [x, y, r] of TANK.wheels) {
      const wh = img(`w${r}`, () => wheelIcon(r));
      if (!ready(wh)) continue;
      c.save(); c.translate(x - TANK.w / 2, y - TANK.ground); c.rotate(s.spin); c.drawImage(wh, -r - 5, -r - 5); c.restore();
    }
    // mắt xích chạy quanh dải xích
    c.strokeStyle = "#7d6f63"; c.lineWidth = 5; c.beginPath();
    const off = (s.spin * 26) % 26;
    for (let x = 84; x < 440; x += 26) { c.moveTo(x + off - 260, -88); c.lineTo(x + off - 260, -80); c.moveTo(x - off + 14 - 260, -11); c.lineTo(x - off + 14 - 260, -4); }
    c.stroke();
    if (v.slow === "mud") { c.fillStyle = "#7a4e2b"; c.strokeStyle = INK; c.lineWidth = 5; for (const [x, y, r] of [[-120, -120, 26], [-30, -170, 20], [70, -118, 30], [150, -92, 20], [-190, -60, 24], [20, -54, 24]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.fill(); c.fillRect(x - 6, y, 12, r + 16); } }
    if (v.shield) this.bubble("47,181,168", now, 0);
    if (v.stormShield) this.bubble("183,224,74", now, 14);
    const fl = 1 - (now - s.flash) / 500;
    if (fl > 0) { c.globalAlpha = fl * 0.7; c.lineWidth = 14; c.strokeStyle = "#fff6e3"; c.beginPath(); c.ellipse(0, -130, 280 + (1 - fl) * 90, 190 + (1 - fl) * 70, 0, 0, 7); c.stroke(); c.globalAlpha = 1; }
    if (s.pop) {
      const left = s.pop.until - now;
      if (left < 0) s.pop = null;
      else { const cr = img("crate", () => crateSVG); const y = -330 - Math.min(60, (2600 - left) / 10); if (ready(cr)) c.drawImage(cr, -90, y - 80, 180, 165); }
    }
    c.restore();
    if (!moving) return;
    const rate = calm ? 0.2 : 1;
    if (Math.random() < dt * 26 * rate) this.bit(s.x - 200 * s.k, s.y - 6, -60 - Math.random() * 90, -20 - Math.random() * 40, -10, 10 * s.k * 2, 34, 0.9, "#ecc68c", false, s.band);
    if (Math.random() < dt * (v.engine >= 2 ? 16 : 7) * rate) this.bit(s.x - 200 * s.k, s.y - 225 * s.k, -90, -50 - Math.random() * 30, 0, 8, 24, 0.9, v.slow === "mine" ? "#3d322b" : "#8d8478", false, s.band);
  }

  private bubble(rgb: string, now: number, grow: number) {
    const { c } = this;
    const p = calm ? 0 : Math.sin(now / 260) * 5;
    c.beginPath(); c.ellipse(0, -128, 288 + grow + p, 186 + grow + p, 0, 0, 7);
    c.fillStyle = `rgba(${rgb},.2)`; c.fill(); c.lineWidth = 10; c.strokeStyle = `rgba(${rgb},.95)`; c.stroke();
    c.lineWidth = 9; c.strokeStyle = "rgba(255,255,255,.75)"; c.beginPath(); c.ellipse(0, -128, 258 + grow, 158 + grow, 0, 3.6, 4.4); c.stroke();
  }

  private fly(band: number, now: number) {
    const { c } = this;
    this.shots = this.shots.filter((sh) => {
      const a = this.seen.get(sh.from), b = this.seen.get(sh.to);
      if (!a || !b) return false;
      if (a.band !== band) return true;
      const p = (now - sh.at) / 550;
      if (p >= 1) { this.splat(b); return false; }
      const x = a.x + 120 * a.k + (b.x - a.x - 120 * a.k) * p, y = a.y - 200 * a.k + (b.y - 110 * b.k - a.y + 200 * a.k) * p - Math.sin(p * Math.PI) * 190;
      c.fillStyle = "#7a4e2b"; c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.arc(x, y, 24, 0, 7); c.fill(); c.stroke();
      return true;
    });
  }

  private dust(dt: number, band: number, moving: boolean, front: boolean) {
    const { c } = this;
    if (band === 0 && dt) this.bits = this.bits.filter((b) => { b.life -= dt; b.vy += b.g * dt; b.x += (b.vx - (moving && !b.line ? 120 : 0)) * dt; b.y += b.vy * dt; b.r = Math.max(0, b.r + b.grow * dt); return b.life > 0 && b.r > 0; });
    for (const b of this.bits) {
      if (b.band !== band || b.line !== front) continue;
      c.globalAlpha = Math.min(1, (b.life / b.max) * (b.line ? 2 : 0.7)); c.fillStyle = b.color;
      c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill();
      if (b.line && b.r > 7) { c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); }
    }
    c.globalAlpha = 1;
  }

  private fog(edge: number, now: number) {
    const { c } = this;
    const x = Math.max(60, edge);
    const g = c.createLinearGradient(0, 0, x + 120, 0);
    g.addColorStop(0, "rgba(96,140,24,.92)"); g.addColorStop(0.7, "rgba(142,196,44,.68)"); g.addColorStop(1, "rgba(183,224,74,0)");
    c.fillStyle = g; c.fillRect(0, 0, x + 120, this.vis);
    c.fillStyle = "rgba(150,205,52,.55)";
    c.beginPath();
    for (let i = 0; i < this.vis / 64; i++) { const y = i * 68 + Math.sin(now / 600 + i * 2) * 14, r = 58 + (i % 3) * 22 + Math.sin(now / 420 + i) * 8; const cx = x - 20 + Math.sin(now / 500 + i * 1.7) * 26; c.moveTo(cx + r, y); c.arc(cx, y, r, 0, 7); }
    c.fill();
    if (!calm && Math.random() < 0.02) { c.strokeStyle = "#f3ffc4"; c.lineWidth = 7; c.beginPath(); let lx = Math.random() * x, ly = 0; c.moveTo(lx, ly); while (ly < 480) c.lineTo((lx += (Math.random() - 0.5) * 110), (ly += 70)); c.stroke(); }
  }

  private label(s: Seen, vw: number) {
    const { c } = this;
    const v = s.car;
    const y = s.y - 285 * s.k - (v.shield ? 26 : 0);
    c.font = "700 25px 'Lexend Variable', sans-serif";
    const name = v.name.length > 14 ? `${v.name.slice(0, 13)}…` : v.name;
    const sp = `${v.speed} km/h`;
    const nw = c.measureText(name).width; c.font = "600 21px 'Lexend Variable', sans-serif"; const sw = c.measureText(sp).width;
    const w = 46 + nw + 18 + sw + 18, x = Math.max(8, Math.min(s.x - w / 2, vw - w - 8));
    c.lineWidth = 5; c.strokeStyle = INK; c.fillStyle = v.id === this.o.me ? "#ffd766" : "#fff6e3"; c.beginPath(); c.roundRect(x, y - 21, w, 42, 9); c.fill(); c.stroke();
    c.fillStyle = v.color; c.beginPath(); c.roundRect(x, y - 21, 38, 42, [9, 0, 0, 9]); c.fill(); c.stroke();
    c.textBaseline = "middle"; c.textAlign = "center"; c.fillStyle = INK; c.font = "24px Bungee, sans-serif"; c.fillText(String(v.rank), x + 19, y + 2);
    c.textAlign = "left"; c.font = "700 25px 'Lexend Variable', sans-serif"; c.fillText(name, x + 48, y + 1);
    c.font = "600 21px 'Lexend Variable', sans-serif"; c.fillStyle = v.slow || v.speed < 100 ? "#b3261e" : v.boost ? "#a34a00" : "#6b4a38"; c.fillText(sp, x + 48 + nw + 14, y + 1);
  }
}
