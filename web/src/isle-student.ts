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
export const seasonLine = (w: IsleWorld) => (w.roll ? "Đang gieo xúc xắc…" : `Mùa ${SEASONS[w.season].name} · còn ${clock(w.next)}`);
const FACES: Season[] = ["spring", "summer", "autumn", "winter"];
/** Xúc xắc bốn mặt mùa, quay vài vòng rồi dừng ở mùa máy chủ đã gieo. */
export const dieHTML = (s: Season) => `<div class="die" aria-hidden="true"><div class="cube" style="--stop:${-1080 - FACES.indexOf(s) * 90}deg">${FACES.map((f, i) => `<i style="transform:rotateY(${i * 90}deg) translateZ(var(--half))">${SEASON_ICON[f]}</i>`).join("")}<i class="cap" style="transform:rotateX(90deg) translateZ(var(--half))"></i><i class="cap" style="transform:rotateX(-90deg) translateZ(var(--half))"></i></div></div>`;

/** Lời nhắc nổi trên bản đồ. */
export function note(t: IsleTick): string {
  const say = (s: string) => `<p class="storm-note" role="status">${s}</p>`;
  if (t.roll) return `<div class="storm-note roll" role="status">${dieHTML(t.roll.season)}<span>Đang gieo xúc xắc xem mùa nào sắp tới…</span></div>`;
  if (t.gale !== null) return say(`Bão tới sau ${t.gale} giây! Ô ven biển nào có tường che thì không sao.`);
  if (t.isle.food < t.isle.need) return say(`Đảo còn ${t.isle.food} lương thực, cuối mùa cần ${t.isle.need}. ${t.me.job === "fisher" ? "Em câu thêm cá nhé!" : "Đội cần thêm ngư dân!"}`);
  return "";
}
/** Đảo có làm được việc này không, chưa tính em có lượt hay chưa. */
function state(t: IsleTick, tool: Tool): { ok: boolean; text: string } {
  if (tool !== "land" && count(t, tool) >= BUILDS[tool].max) return { ok: false, text: "Đã xây đủ" };
  if (tool === "citadel" && t.isle.good < t.isle.landNeed) return { ok: false, text: `Cần ${t.isle.landNeed} ô lành` };
  const lack = t.isle.prices[tool] - t.isle.food;
  if (lack > 0 && !(tool === "land" && t.isle.broken)) return { ok: false, text: `Thiếu ${lack} lương thực` };
  return { ok: true, text: "Làm được" };
}
export class Island {
  readonly sea = new Sea();
  private view: SeaView | null = null;
  private tool: BuildId = "citadel";
  private busy = 0;
  private t: IsleTick | null = null;
  private o: { send: (tool: Tool, at?: Spot) => void; /** Em bấm một ô sáng, hoặc bấm vào biển khi không có ô nào sáng. */ tap: (at?: Spot) => void };
  constructor(o: Island["o"]) { this.o = o; }
  load(m: IsleMap) { this.sea.load(m); }
  mount(isle: number) {
    this.destroy();
    this.view = new SeaView($<HTMLCanvasElement>(".field canvas"), this.sea, { isle, onPick: (s) => this.o.tap(s), onTap: () => this.o.tap() });
  }
  destroy() { this.view?.destroy(); this.view = null; }
  private current(): Tool | null { const j = this.t?.me.job; return j === "digger" ? "land" : j === "builder" ? this.tool : null; }
  choose(tool: string) { this.tool = tool as BuildId; if (this.t) this.draw(this.t); }
  /** Dùng một lượt vào ô `at`, hoặc để máy chọn ô giúp nếu không truyền. Trả về false nếu em chưa có lượt hay đảo chưa làm nổi. */
  go(at?: Spot): boolean {
    const tool = this.current();
    if (!tool || !this.t?.me.acts || this.t.paused || !state(this.t, tool).ok) return false;
    if (Date.now() >= this.busy) { this.busy = Date.now() + 700; this.o.send(tool, at); } // tránh bấm đúp tốn hai lượt
    return true;
  }
  /** Chữ trên nút lớn, và việc em sẽ làm được khi trả lời đúng. */
  get act(): { name: string; ok: boolean } {
    const tool = this.current();
    if (!tool) return { name: "Thả câu", ok: true };
    return { name: tool === "land" ? "Lấp đất" : tool === "citadel" ? "Xây thành" : `Xây ${BUILDS[tool].name.toLowerCase()}`, ok: state(this.t!, tool).ok };
  }
  draw(t: IsleTick) {
    this.t = t;
    const x = t.isle, tool = this.current(), st = tool && state(t, tool);
    this.view?.light(tool && st!.ok && !t.paused ? spots(this.sea.cells, this.sea.R, x.id, tool, SEASONS[t.season].reach).filter(([a, b]) => tool !== "land" || x.prices.land <= x.food || this.sea.cells.has(`${a},${b}`)) : []);
    paint($(".stat"), `<b>${x.land}</b> ô đất${x.broken ? ` (hư ${x.broken})` : ""} · thành cấp <b>${x.level}</b> · <b>${vn(x.score)}</b> điểm · cuối mùa ăn <b>${x.need}</b>`);
    const what = !tool ? "Đúng một câu thì câu được cá cho cả đảo" : !st!.ok ? `${st!.text}. Em trả lời để dành lượt nhé` : tool === "citadel" ? `Bấm vào thành để góp lượt. Cấp ${x.level + 1}: ${x.work}/${x.workNeed}` : tool === "land" ? `Bấm một ô sáng để lấp, tốn ${x.prices.land} lương thực${x.broken ? ", sửa ô hư miễn phí" : ""}` : `${BUILDS[tool].desc}. Bấm một ô sáng để xây`;
    paint($(".dock .extra"), `<p class="job-note">${what}.</p>
    ${t.me.job === "builder" ? `<div class="tools">${(Object.keys(BUILDS) as BuildId[]).map((b) => { const full = count(t, b) >= BUILDS[b].max; return `<button data-tool="${b}" aria-pressed="${b === this.tool}">${BUILD_ICON[b]}<b>${BUILDS[b].name} ${count(t, b)}/${BUILDS[b].max}</b><span class="price ${state(t, b).ok ? "" : "no"}">${full ? "Đủ" : `${FOOD_ICON}${x.prices[b]}`}</span></button>`; }).join("")}</div>` : ""}
    <div class="jobs" role="group" aria-label="Chọn nghề">${(Object.keys(JOBS) as Job[]).map((j) => `<button data-job="${j}" aria-pressed="${j === t.me.job}">${JOB_ICON[j]}<span><b>${JOBS[j].name}</b>${t.mode === "team" ? `<small>${x.jobs[j]} bạn</small>` : ""}</span></button>`).join("")}</div>`);
  }
}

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
