// Mặt hồ trên màn hình chiếu: tối đa 5 thuyền, cá nhảy khi có em câu được. Chuyển động đều bằng CSS cho nhẹ máy.
import type { FishId } from "../../src/config";
import type { FishScreenTick } from "../../src/protocol";
import { dataUrl } from "./art";
import { C } from "./brand/style";
import { fishSVG } from "./brand/lake";
import { lakeBackSVG } from "./brand/scenes";
import { boatImg } from "./fish-student";
import { esc, paint, vn } from "./ui";

/** Trái, trên, rộng tính theo phần trăm khung 16:9; hàng trước to hơn hàng sau. */
const SLOTS = [[3, 62, 23], [35, 62, 23], [67, 62, 23], [17, 38, 19], [48, 38, 19]] as const;
const fishImg = (id: FishId) => dataUrl(fishSVG(id));

export class Lake {
  private stage: HTMLElement;
  private slots = new Map<string, number>();
  constructor(box: HTMLElement) {
    const swim = (["chep", "tre", "koi", "ro"] as const).map((f, i) => `<img alt="" class="swim" style="--y:${91 + (i % 3) * 2}%;--d:${26 + i * 7}s;--w:${7 + (i % 2) * 2}%;animation-delay:-${i * 9}s" src="${fishImg(f)}">`).join("");
    box.innerHTML = `<div class="lake-stage"><div class="lake-back">${lakeBackSVG()}</div>${swim}<div class="boats"></div></div>`;
    this.stage = box.firstElementChild as HTMLElement;
  }
  update(m: FishScreenTick) {
    // Em nào còn trong top 5 thì giữ nguyên chỗ, thuyền không nhảy lung tung.
    const names = new Set(m.boats.map((b) => b.name));
    for (const k of this.slots.keys()) if (!names.has(k)) this.slots.delete(k);
    const boats = this.stage.querySelector<HTMLElement>(".boats")!;
    for (const el of [...boats.children] as HTMLElement[]) if (!names.has(el.dataset.name!)) el.remove();
    for (const b of m.boats) {
      let i = this.slots.get(b.name);
      if (i === undefined) { const used = new Set(this.slots.values()); i = SLOTS.findIndex((_, k) => !used.has(k)); this.slots.set(b.name, i); }
      let el = ([...boats.children] as HTMLElement[]).find((x) => x.dataset.name === b.name);
      if (!el) {
        const [x, y, w] = SLOTS[i];
        el = document.createElement("div");
        el.className = "boat"; el.dataset.name = b.name;
        el.style.cssText = `left:${x}%;top:${y}%;width:${w}%;--water:${i < 3 ? C.waterD : C.water};z-index:${i < 3 ? 2 : 1};--delay:-${i * 0.7}s`;
        el.innerHTML = `<div class="hull"></div><svg class="wake" viewBox="0 0 560 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 14 Q35 2 70 14 T140 14 T210 14 T280 14 T350 14 T420 14 T490 14 T560 14 V60 H0Z"/></svg><p class="sign" style="--c:${b.color}"></p>`;
        boats.append(el);
      }
      paint(el.querySelector<HTMLElement>(".hull")!, boatImg(b.color, b.name, b.rod, b.rank === 1 ? "happy" : "calm"));
      paint(el.querySelector<HTMLElement>(".sign")!, `<i>${b.rank}</i><span>${esc(b.name)}</span><b class="num">${vn(b.score)} xu</b>`);
    }
    m.splash.slice(-3).forEach((f, i) => this.leap(f, i * 220));
  }
  private leap(f: FishId, wait: number) {
    const el = Object.assign(document.createElement("img"), { src: fishImg(f), alt: "", className: "leap" });
    el.style.left = `${4 + Math.random() * 86}%`;
    el.style.animationDelay = `${wait}ms`;
    el.onanimationend = () => el.remove();
    this.stage.append(el);
  }
}
