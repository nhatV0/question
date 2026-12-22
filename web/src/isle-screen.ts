// Màn hình chiếu của trò Thế giới hậu tận thế: cả bản đồ, mùa, xúc xắc, bảng xếp hạng.
import { SEASONS } from "../../src/config";
import type { IsleMap, IsleScreenTick } from "../../src/protocol";
import { podiumSVG } from "./art";
import { citadelSVG, SEASON_ICON } from "./brand/isle";
import { Sea, SeaView } from "./isle-sea";
import { dieHTML } from "./isle-student";
import { $, clock, esc, paint, vn } from "./ui";

export class World {
  private sea = new Sea();
  private view: SeaView | null = null;
  load(m: IsleMap) { this.sea.load(m); }
  mount(canvas: HTMLCanvasElement) { this.view?.destroy(); this.view = new SeaView(canvas, this.sea, { labels: true }); }
  destroy() { this.view?.destroy(); this.view = null; }
  update(m: IsleScreenTick) {
    this.sea.update(m);
    const s = SEASONS[m.season];
    paint($(".season"), `${SEASON_ICON[m.season]}<p><b>Mùa ${s.name}</b><span>${m.gale === null ? s.desc : `Bão tới sau ${m.gale} giây!`}</span></p><p class="next num"><small>${m.roll ? "Đang gieo" : "Gieo xúc xắc sau"}</small>${m.roll ? "…" : clock(m.next)}</p>`);
  }
}
export const rollHTML = (m: IsleScreenTick) => (m.roll ? `<div class="banner dice">${dieHTML(m.roll.season)}Mùa nào sắp tới?</div>` : "");
const top = (m: IsleScreenTick, h: "h2" | "h3") => `<${h}>${m.mode === "team" ? "Top 5 chăm việc" : "Top 5 hòn đảo"}</${h}><ol>${m.top.map((p) => `<li data-r="${p.rank}" style="--c:${p.color}"><span class="n">${esc(p.name)}</span><span class="num">${vn(p.score)} ${m.mode === "team" ? "việc" : "điểm"}</span></li>`).join("")}</ol>`;
/** Hai góc trống của tấm bản đồ: các đảo ở trên phải, năm bạn chăm việc ở dưới trái. */
export const boards = (m: IsleScreenTick): [string, string] => (m.mode !== "team" ? [top(m, "h2"), ""] : [`<h2>Các đảo</h2><ol>${m.isles.map((x) => `<li data-r="${x.rank}" style="--c:${x.color}"><span class="n">${esc(x.name)}</span><span class="num">${vn(x.score)} điểm</span></li>`).join("")}</ol>`, top(m, "h2")]);
export const finalHTML = (m: IsleScreenTick) => {
  const spot = (i: number) => { const x = m.isles[i]; return x ? `<div class="keep p${i + 1}">${citadelSVG(x.color, x.level)}<span>${esc(x.name)}<br>${vn(x.score)} điểm, ${x.land} ô</span></div>` : ""; };
  return `<div class="scene final"><h2>${esc(m.isles[0]?.name ?? "")} phồn thịnh nhất!</h2><div class="podium">${podiumSVG}${spot(0)}${spot(1)}${spot(2)}</div><section class="plate">${top(m, "h3")}<p class="muted" style="font-size:2.2vh;margin-top:1.5vh">Thứ hạng của từng bạn hiện trên máy của bạn đó.</p></section></div>`;
};
