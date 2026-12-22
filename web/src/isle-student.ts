// Phần riêng của trò Thế giới hậu tận thế trên máy học sinh: chọn nghề, chọn việc, bấm ô trên đảo, màn hình kết thúc.
import { BUILDS, FISH, JOBS, SEASONS, type BuildId, type FishId, type Job, type Season } from "../../src/config";
import { spots, type Spot, type Tool } from "../../src/isle-map";
import type { IsleMap, IsleTick, IsleWorld } from "../../src/protocol";
import { BUILD_ICON, citadelSVG, FOOD_ICON, JOB_ICON, SEASON_ICON } from "./brand/isle";
import { fishSVG } from "./brand/lake";
import { Sea, SeaView } from "./isle-sea";
import { $, clock, esc, paint, vn } from "./ui";

export const lobbyNote = `<p>Nước biển đã phủ kín thế giới. Trả lời đúng để câu cá, lấp đất và xây thành cho đảo của mình. Hết giờ, đảo phồn thịnh nhất thì thắng.</p>`;
const count = (t: IsleTick, id: BuildId) => (id === "citadel" ? t.isle.level : t.isle[id]);
export const seasonLine = (w: IsleWorld) => (w.roll ? "Đang gieo xúc xắc…" : `Mùa ${SEASONS[w.season].name} · đổi mùa sau ${clock(w.next)}`);
const FACES: Season[] = ["spring", "summer", "autumn", "winter"];
/** Xúc xắc bốn mặt mùa, quay vài vòng rồi dừng ở mùa máy chủ đã gieo. */
export const dieHTML = (s: Season) => `<div class="die" aria-hidden="true"><div class="cube" style="--stop:${-1080 - FACES.indexOf(s) * 90}deg">${FACES.map((f, i) => `<i style="transform:rotateY(${i * 90}deg) translateZ(var(--half))">${SEASON_ICON[f]}</i>`).join("")}<i class="cap" style="transform:rotateX(90deg) translateZ(var(--half))"></i><i class="cap" style="transform:rotateX(-90deg) translateZ(var(--half))"></i></div></div>`;

/** Lời nhắc phía trên câu hỏi. */
export function note(t: IsleTick): string {
  const say = (s: string) => `<p class="storm-note" role="status">${s}</p>`;
  if (t.roll) return `<div class="storm-note roll" role="status">${dieHTML(t.roll.season)}<span>Đang gieo xúc xắc xem mùa nào sắp tới…</span></div>`;
  if (t.gale !== null) return say(`Bão tới sau ${t.gale} giây! Ô ven biển nào có tường che thì không sao.`);
  if (t.me.acts && canWork(t)) return `<div class="storm-note acts"><span>Em đang có ${t.me.acts} lượt chưa dùng.</span><button class="btn small" data-go="shopping">Ra đảo</button></div>`;
  if (t.isle.food < t.isle.need) return say(`Đảo còn ${t.isle.food} lương thực, cuối mùa cần ${t.isle.need}. ${t.me.job === "fisher" ? "Em câu thêm cá nhé!" : "Đội cần thêm ngư dân!"}`);
  return "";
}
function state(t: IsleTick, tool: Tool): { ok: boolean; text: string } {
  if (tool !== "land" && count(t, tool) >= BUILDS[tool].max) return { ok: false, text: "Đã xây đủ" };
  if (tool === "citadel" && t.isle.good < t.isle.landNeed) return { ok: false, text: `Cần ${t.isle.landNeed} ô lành` };
  const lack = t.isle.prices[tool] - t.isle.food;
  if (lack > 0 && !(tool === "land" && t.isle.broken)) return { ok: false, text: `Thiếu ${lack} lương thực` };
  return t.me.acts ? { ok: true, text: "Làm được" } : { ok: false, text: "Chờ có lượt" };
}
/** Có lượt và có ít nhất một việc trả nổi. */
export const canWork = (t: IsleTick) => t.me.acts > 0 && t.me.job !== "fisher" && (t.me.job === "digger" ? state(t, "land").ok : (Object.keys(BUILDS) as BuildId[]).some((b) => state(t, b).ok));

export class Island {
  readonly sea = new Sea();
  private views: SeaView[] = [];
  private tool: BuildId = "citadel";
  private busy = 0;
  private t: IsleTick | null = null;
  private send: (tool: Tool, at?: Spot) => void;
  constructor(send: (tool: Tool, at?: Spot) => void) { this.send = send; }
  load(m: IsleMap) { this.sea.load(m); }
  mount(isle: number) {
    this.destroy();
    this.views = [new SeaView($<HTMLCanvasElement>(".strip canvas"), this.sea, { isle }), new SeaView($<HTMLCanvasElement>(".isle-map canvas"), this.sea, { isle, onPick: (s) => this.go(s) })];
  }
  destroy() { for (const v of this.views) v.destroy(); this.views = []; }
  private current(): Tool | null { const j = this.t?.me.job; return j === "digger" ? "land" : j === "builder" ? this.tool : null; }
  choose(tool: string) { this.tool = tool as BuildId; if (this.t) this.draw(this.t); }
  /** Bấm một ô, hoặc để máy chọn giúp nếu không truyền ô. */
  go(at?: Spot) {
    const tool = this.current();
    if (!tool || !this.t || this.t.paused || !state(this.t, tool).ok || Date.now() < this.busy) return;
    this.busy = Date.now() + 700; // tránh bấm đúp tốn hai lượt
    this.send(tool, at);
  }
  draw(t: IsleTick) {
    this.t = t;
    const x = t.isle, tool = this.current(), st = tool && state(t, tool), poor = x.food < x.need;
    this.views[1]?.light(tool && st!.ok && !t.paused ? spots(this.sea.cells, this.sea.R, x.id, tool, SEASONS[t.season].reach).filter(([a, b]) => tool !== "land" || x.prices.land <= x.food || this.sea.cells.has(`${a},${b}`)) : []);
    paint($(".isle-top"), `<ul class="isle-stats num"><li class="${poor ? "low" : ""}">${FOOD_ICON}<b>${vn(x.food)}</b><span>cuối mùa ăn ${x.need}</span></li><li><b>${x.land}</b><span>ô đất${x.broken ? `, hư ${x.broken}` : ""}</span></li><li><b>Cấp ${x.level}</b><span>thành chính</span></li><li><b>${vn(x.score)}</b><span>điểm đảo</span></li></ul>
    <div class="jobs" role="group" aria-label="Chọn nghề">${(Object.keys(JOBS) as Job[]).map((j) => `<button data-job="${j}" aria-pressed="${j === t.me.job}">${JOB_ICON[j]}<b>${JOBS[j].name}</b>${t.mode === "team" ? `<small>${x.jobs[j]} bạn</small>` : ""}</button>`).join("")}</div>
    ${t.me.job === "builder" ? `<div class="tools">${(Object.keys(BUILDS) as BuildId[]).map((b) => { const s = state(t, b), full = count(t, b) >= BUILDS[b].max; return `<button class="item" data-tool="${b}" aria-pressed="${b === this.tool}">${BUILD_ICON[b]}<b>${BUILDS[b].name}</b><span>${count(t, b)}/${BUILDS[b].max}</span><span class="price ${s.ok || !t.me.acts ? "" : "no"}">${full ? "Đủ" : `${FOOD_ICON}${x.prices[b]}`}</span></button>`; }).join("")}</div><p class="job-note"><b>${BUILDS[this.tool].name}:</b> ${BUILDS[this.tool].desc}.${this.tool === "citadel" && x.level < BUILDS.citadel.max ? ` Cấp ${x.level + 1}: ${x.work}/${x.workNeed} lượt.` : ""}</p>${this.tool === "citadel" ? `<span class="bar" style="--p:${x.level < BUILDS.citadel.max ? x.work / x.workNeed : 1}"><i></i></span>` : ""}` : `<p class="job-note">${JOBS[t.me.job].desc}.</p>`}`);
    const what = !tool ? "Câu cá xong, lương thực tự về kho của đảo" : !st!.ok ? (t.me.acts ? st!.text : "Trả lời đúng một câu để có lượt") : tool === "citadel" ? "Bấm vào thành để góp một lượt" : tool === "land" ? `Bấm một ô sáng. Lấp đất tốn ${x.prices.land} lương thực${x.broken ? ", sửa ô hư miễn phí" : ""}` : "Bấm một ô sáng để xây";
    paint($(".isle-bottom"), `<p>${tool ? `<b>${t.me.acts} lượt.</b> ` : ""}${what}.</p>${tool ? `<button class="btn main" data-auto ${st!.ok ? "" : "disabled"}>${tool === "citadel" ? "Góp một lượt" : "Chọn ô giúp em"}</button>` : ""}`);
  }
}
export const paneHTML = `<div class="shop isle"><div class="isle-top"></div><div class="isle-map"><canvas role="img" aria-label="Bản đồ đảo của em"></canvas></div><div class="isle-bottom"></div></div>`;

export function overHTML(t: IsleTick): string {
  const n = t.me.ok + t.me.bad, x = t.isle, win = x.rank === 1;
  const got = (Object.keys(FISH) as FishId[]).filter((f) => t.me.caught[f]);
  return `<div class="lobby-car keep">${citadelSVG(x.color, x.level)}</div>
  <section class="plate over"><h2>${win ? "Đảo phồn thịnh nhất!" : "Hết giờ rồi!"}</h2>
  <p>${t.mode === "team" ? `${esc(x.name)} về thứ <b>${x.rank}</b>` : "Đảo của em"}: ${vn(x.score)} điểm, ${x.land} ô đất, thành cấp ${x.level}.</p>
  <div><p>${t.mode === "team" ? "Hạng chăm việc của em" : "Hạng của em"}</p><p class="rank">${t.me.rank}</p><p class="muted">trên ${t.me.of} bạn</p></div>
  <div class="stats"><div><b>${t.me.ok}</b>câu đúng</div><div><b>${n ? Math.round((t.me.ok / n) * 100) : 0}%</b>tỉ lệ đúng</div><div><b>${vn(t.me.earned)}</b>việc đã làm</div></div>
  ${got.length ? `<div class="caught"><p>Em câu được ${got.length}/${Object.keys(FISH).length} loại cá</p><ul>${got.map((f) => `<li>${fishSVG(f)}<span>${FISH[f].name} x${t.me.caught[f]}</span></li>`).join("")}</ul></div>` : ""}
  <button class="btn" data-again>Vào phòng khác</button></section>`;
}
