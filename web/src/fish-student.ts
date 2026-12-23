// Phần riêng của trò Câu cá trên máy học sinh: thuyền, cửa hàng, con cá vừa câu, màn hình kết thúc.
import { BAITS, BUCKET, FISH, RODS, TANGLE, type BaitId, type FishId } from "../../src/config";
import type { FishItem } from "../../src/fish";
import type { FishTick, ServerMsg } from "../../src/protocol";
import { dataUrl, ICONS } from "./art";
import { ICONS2 } from "./brand/icons";
import { FOOD_ICON } from "./brand/isle";
import { boatSVG, fishSVG, RARITY } from "./brand/lake";
import { LAKE_MID, lakeBackSVG } from "./brand/scenes";
import { HAIRS, type Person } from "./brand/people";
import { esc, vn } from "./ui";

/** Mỗi tên luôn ra một dáng người, để em nhận ra thuyền của mình trên màn hình lớn. */
export function looks(name: string, mood: Person["mood"] = "calm"): Omit<Person, "color" | "pose"> {
  let h = 7;
  for (const c of name) h = (h * 31 + c.codePointAt(0)!) >>> 0;
  return { outfit: "angler", hair: HAIRS[h % 4], skin: ((Math.floor(h / 4) % 3) + 1) as 1 | 2 | 3, mood };
}
export const boatImg = (color: string, name: string, rod: number, mood?: Person["mood"]) => `<img alt="" src="${dataUrl(boatSVG(color, looks(name, mood), rod))}">`;
const stars = (id: FishId) => "★".repeat(RARITY[FISH[id].rarity].stars);

export const lobbyNote = `<p>Trả lời đúng để câu cá, cá bán ngay lấy xu. Hết giờ, ai nhiều xu nhất thì thắng.</p>`;

/** Mặt hồ kín phần chơi. Thuyền vẽ riêng trong `.hull` để đổi cần câu mà không dựng lại cả hồ. */
export const lakeHTML = `<div class="my-lake"><img class="back" alt="" src="${dataUrl(lakeBackSVG())}">${(["chep", "tre", "koi", "ro"] as const).map((f, i) => `<img alt="" class="swim" style="--y:${[78, 88, 82, 93][i]}%;--d:${22 + i * 6}s;--w:${62 + (i % 2) * 22}px;animation-delay:-${i * 8}s" src="${dataUrl(fishSVG(f))}">`).join("")}<div class="boat"><div class="hull"></div><svg class="wake" viewBox="0 0 560 60" preserveAspectRatio="none" aria-hidden="true"><path fill="${LAKE_MID}" d="M0 14 Q35 2 70 14 T140 14 T210 14 T280 14 T350 14 T420 14 T490 14 T560 14 V60 H0Z"/></svg></div></div>`;
export const gear = (t: FishTick) => `${RODS[t.me.rod].name}${t.me.bait ? ` · ${BAITS[t.me.bait.id].name} còn ${t.me.bait.left} lần` : ""}`;
export const place = (t: FishTick) => (t.team ? `${t.team.name}: thứ ${t.team.rank}/${t.team.of}` : `Hạng ${t.me.rank}/${t.me.of}`);

/** Con cá hiện giữa cảnh chơi; nút kéo cá là nút lớn bên dưới. Trò 3 cũng câu cá, nhưng được lương thực thay vì xu. */
export function haulHTML(stage: "bite" | "show", r: Extract<ServerMsg, { t: "result" }>): string {
  if (stage === "bite") return `<div class="haul bite" role="status"><b>Đúng rồi! Cá cắn câu!</b></div>`;
  const f = FISH[r.fish!], look = RARITY[f.rarity];
  return `<div class="haul landed ${f.rarity}" role="status"><span class="rarity" style="--c:${look.color}">${look.name} ${stars(r.fish!)}</span><div class="art">${fishSVG(r.fish!)}</div><b>${f.name}</b><span class="gain num">${r.food ? FOOD_ICON : ICONS.coin}+${r.gain} ${r.food ? "lương thực" : "xu"}</span>${r.first ? `<span class="new">Lần đầu em câu được!</span>` : ""}</div>`;
}

export function status(t: FishTick, id: FishItem): { ok: boolean; text: string; /** Chỉ thiếu xu. */ poor?: boolean } {
  const lack = (price: number) => (t.me.coins < price ? { ok: false, text: `Còn thiếu ${price - t.me.coins} xu`, poor: true } : { ok: true, text: "Mua được" });
  if (id === "rod" || id === "bucket") { const p = t.me.prices[id]; return p === null ? { ok: false, text: "Đã tối đa" } : lack(p); }
  if (id === "tangle") return t.team!.ready ? { ok: false, text: `Hồi sau ${t.team!.ready} giây` } : t.foes.length ? lack(TANGLE.price) : { ok: false, text: "Không có đội khác" };
  if (t.me.bait) return { ok: false, text: t.me.bait.id === id ? `Đang dùng, còn ${t.me.bait.left} lần` : "Đang dùng mồi khác" };
  return lack(BAITS[id].price);
}
export const items = (t: FishTick): FishItem[] => ["rod", "bucket", ...(Object.keys(BAITS) as BaitId[]), ...(t.team ? ["tangle" as const] : [])];

export function shopHTML(t: FishTick): string {
  const card = (id: FishItem, icon: string, name: string, desc: string, price: number | null) => {
    const s = status(t, id);
    return `<button class="item" data-buy="${id}" aria-disabled="${!s.ok || t.paused}"><span class="top">${icon}<span class="price">${price === null ? "" : `${ICONS.coin}${price}`}</span></span><b>${name}</b><span>${desc}</span><span class="state">${s.text}</span></button>`;
  };
  const next = RODS[t.me.rod + 1] ?? RODS[t.me.rod], tier = Math.min(t.me.rod + 2, RODS.length);
  const pct = (n: number) => Math.round(n * BUCKET.bonus * 100);
  const full = t.me.bucket >= BUCKET.max;
  const bait = (id: BaitId, icon: string) => card(id, ICONS2[icon].svg, BAITS[id].name, BAITS[id].desc, BAITS[id].price);
  return `<div class="shop">${t.me.lucky ? `<p class="storm-note">Đàn cá đang bơi gần thuyền em, không lo vớt nhầm giày.</p>` : ""}${t.left <= 60 ? `<p class="storm-note">Sắp hết giờ. Giữ xu lại thì hạng cao hơn.</p>` : ""}
  <h2>Dùng cả trận</h2><div class="grid">${card("rod", ICONS2[`rod${tier}`].svg, next.name, `Cá hiếm ${next.odds.rare}%, huyền thoại ${next.odds.legend}%`, t.me.prices.rod)}${card("bucket", ICONS2.bucket.svg, `Xô cá cấp ${full ? t.me.bucket : t.me.bucket + 1}`, `Cá tươi hơn, bán thêm ${pct(full ? t.me.bucket : t.me.bucket + 1)}%`, t.me.prices.bucket)}</div>
  <h2>Mồi câu</h2><div class="grid">${bait("worm", "bait1")}${bait("shrimp", "bait2")}${bait("glow", "bait3")}</div>
  ${t.team ? `<h2>Trêu đội bạn</h2><div class="grid">${card("tangle", ICONS2.tangle.svg, TANGLE.name, `${TANGLE.hits} bạn của một đội phải gỡ dây ${TANGLE.secs} giây`, TANGLE.price)}</div>` : ""}</div>`;
}

export function overHTML(t: FishTick, name: string): string {
  const n = t.me.ok + t.me.bad, win = (t.team ?? t.me).rank === 1;
  const got = (Object.keys(FISH) as FishId[]).filter((f) => t.me.caught[f]);
  return `<div class="lobby-car">${boatImg(t.me.color, name, t.me.rod, win ? "happy" : "calm")}</div>
  <section class="plate over"><h2>${win ? "Chiến thắng!" : "Hết giờ rồi!"}</h2>
  ${t.team ? `<p>${esc(t.team.name)} về thứ <b>${t.team.rank}</b>, trung bình ${vn(t.team.score)} xu mỗi bạn.</p>` : ""}
  <div><p>Hạng của em</p><p class="rank">${t.me.rank}</p><p class="muted">trên ${t.me.of} bạn</p></div>
  <div class="stats"><div><b>${t.me.ok}</b>câu đúng</div><div><b>${n ? Math.round((t.me.ok / n) * 100) : 0}%</b>tỉ lệ đúng</div><div><b>${vn(t.me.coins)}</b>xu còn lại</div></div>
  ${got.length ? `<div class="caught"><p>Em câu được ${got.length}/${Object.keys(FISH).length} loại</p><ul>${got.map((f) => `<li>${fishSVG(f)}<span>${FISH[f].name} x${t.me.caught[f]}</span></li>`).join("")}</ul></div>` : ""}
  <button class="btn" data-again>Vào phòng khác</button></section>`;
}
