// Hình của trò Thế giới hậu tận thế: công trình dựng từ phế liệu trên đảo giữa biển, và màu của bốn mùa.
import type { BuildId, Job, Season } from "../../../src/config";
import { fishSVG } from "./lake";
import { wallSVG } from "./map";
import { at, C, dot, flat, form, groundShadow, limb, LINE, place, rivets, shade, stroke, svg } from "./style";

/** Khối hộp nhìn chéo, tỉ lệ 2:1 như ô đất. (x, y) là góc đáy gần người xem, w là nửa bề ngang. */
function block(x: number, y: number, w: number, h: number, left: string, right: string, top: string, line: number = LINE.outer): string {
  return form(`M${x - w} ${y - w / 2} L${x} ${y} V${y - h} L${x - w} ${y - w / 2 - h}Z`, left, line, flat(`M${x - w} ${y - w / 2 - h * 0.3} L${x} ${y - h * 0.3} V${y} L${x - w} ${y - w / 2}Z`, shade(left, -0.25)))
    + form(`M${x + w} ${y - w / 2} L${x} ${y} V${y - h} L${x + w} ${y - w / 2 - h}Z`, right, line, flat(`M${x + w} ${y - w / 2 - h * 0.3} L${x} ${y - h * 0.3} V${y} L${x + w} ${y - w / 2}Z`, shade(right, -0.25)))
    + form(`M${x} ${y - h - w} L${x + w} ${y - h - w / 2} L${x} ${y - h} L${x - w} ${y - h - w / 2}Z`, top, line);
}
/** Ô cửa nằm trên mặt trái (side -1) hoặc mặt phải (1), cách góc gần d, cao z. */
const pane = (x: number, y: number, side: 1 | -1, d: number, z: number, w: number, h: number, fill: string) =>
  form(`M${x + side * d} ${y - d / 2 - z} l${side * w} ${-w / 2} v${-h} l${-side * w} ${w / 2}Z`, fill, LINE.detail);

/** Thành chính cấp 0 tới 5: mỗi cấp chồng thêm một tầng. Khung 280 rộng, đáy ở giữa cạnh dưới. */
export const citadelH = (level: number) => 220 + level * 46;
export function citadelSVG(color: string, level = 0): string {
  const H = citadelH(level), wide = 74 + level * 9, floors = level + 1;
  const skins = [[C.rust, C.rustD, C.rustL], [C.steelL, C.steel, C.steelL], [C.wood, C.woodD, C.sand]] as const;
  let y = H - 12, body = groundShadow(140, y - wide / 2, wide + 22);
  for (let i = 0; i < floors; i++) {
    const w = wide - i * 9, h = 46, [l, r, t] = skins[i % 3];
    body += block(140, y, w, h, l, r, t) + pane(140, y, -1, 14, 10, w * 0.32, 20, i ? C.teal : C.ink) + pane(140, y, 1, 14, 12, w * 0.3, 16, C.teal)
      + (w > 60 ? pane(140, y, -1, w * 0.62, 12, w * 0.2, 14, C.steelL) + rivets([140 + w - 8, y - w / 2 - 6], [140 - w + 8, y - w / 2 - 6]) : "");
    y -= h + 4.5;
  }
  const w = wide - floors * 9 + 16, cd = shade(color, -0.3);
  body += stroke(`M140 ${y - w / 2 - 40} V${y - w / 2 - 104}`, 7) + form(`M143 ${y - w / 2 - 102} c18 -9 28 9 52 0 l-9 17 l9 17 c-24 9 -34 -9 -52 0Z`, color, LINE.part)
    + form(`M140 ${y - w / 2 - 52} L${140 + w} ${y - w / 2} L140 ${y} L${140 - w} ${y - w / 2}Z`, color, LINE.outer, flat(`M140 ${y - w / 2 - 52} L${140 + w} ${y - w / 2} L140 ${y}Z`, cd)) + stroke(`M140 ${y - w / 2 - 48} V${y - 4}`, 4);
  return svg(280, H, body);
}
/** Bến cá: cầu gỗ, giá phơi cá. */
export const dockSVG = svg(140, 130, groundShadow(70, 96, 58) + block(70, 118, 56, 14, C.wood, C.woodD, C.sand) + stroke("M42 76 L98 104 M56 69 L112 97 M28 83 L84 111", 4, C.woodD)
  + limb("M34 82 V26", 7, C.wood, 4) + limb("M106 82 V26", 7, C.wood, 4) + stroke("M34 32 H106", 5) + place(fishSVG("chep"), 34, 32, 40) + place(fishSVG("ro"), 68, 32, 40) + form("M96 14 H116 V30 H96Z", C.teal, LINE.detail));
/** Nhà kho: bồn sắt có mái và ống thông hơi. */
export const storeSVG = svg(140, 170, groundShadow(70, 140, 54) + form("M22 70 V134 C22 162 118 162 118 134 V70Z", C.steelL, LINE.outer, flat("M74 60 H118 V134 C118 148 96 155 74 155Z", C.steel) + flat("M22 112 C22 132 118 132 118 112 V134 C118 162 22 162 22 134Z", C.steelD))
  + stroke("M22 100 C22 120 118 120 118 100", 5) + form("M14 72 L70 18 L126 72 C126 94 14 94 14 72Z", C.rust, LINE.outer, flat("M70 18 L126 72 C126 84 98 88 70 88Z", C.rustD)) + form("M58 12 H82 V32 H58Z", C.teal, LINE.part) + form("M34 112 L58 118 V150 L34 142Z", C.wood, LINE.part) + rivets([88, 126], [106, 121], [88, 146], [106, 140]));
/** Phế tích: tòa nhà của thế giới cũ, nghiêng và ngập một phần. */
export const ruinSVG = svg(150, 230, groundShadow(74, 196, 62) + `<g transform="rotate(-7 74 200)">`
  + form("M22 186 L74 212 V34 L56 48 L48 30 L36 52 L22 40Z", C.steelL, LINE.outer, flat("M22 150 L74 176 V212 L22 186Z", C.steel)) + form("M126 186 L74 212 V34 L92 44 L100 22 L112 46 L126 36Z", C.steel, LINE.outer, flat("M126 150 L74 176 V212 L126 186Z", C.steelD))
  + [0, 1, 2, 3].map((i) => pane(74, 206 - i * 34, -1, 9, 14, 13, 15, i === 2 ? C.teal : C.ink) + pane(74, 206 - i * 34, -1, 31, 14, 13, 15, C.ink) + pane(74, 206 - i * 34, 1, 9, 14, 13, 15, C.ink) + pane(74, 206 - i * 34, 1, 31, 14, 13, 15, i === 1 ? C.teal : C.ink)).join("") + "</g>"
  + form("M6 200 L20 176 L42 184 L52 208 L30 216Z", C.rust, LINE.part) + limb("M112 206 C128 190 122 172 136 160", 7, C.cactus, 4) + form("M128 160 C130 146 146 146 146 158 C144 168 132 170 128 160Z", C.grass, LINE.detail));
const LEAF: Record<Season, [string, string]> = { spring: ["#e58a7b", "#c9673f"], summer: [C.grass, C.grassD], autumn: [C.amber, C.amberD], winter: [C.cream, C.waterL] };
export const treeSVG = (s: Season) => svg(110, 150, groundShadow(55, 136, 34) + limb("M55 134 V86", 12, C.wood, 6)
  + form("M16 84 C0 62 16 40 32 44 C32 18 74 14 80 40 C100 38 108 66 92 84 C74 98 34 98 16 84Z", LEAF[s][0], LINE.outer, flat("M16 84 C8 74 8 64 12 58 C34 80 76 80 98 58 C100 68 98 78 92 84 C74 98 34 98 16 84Z", LEAF[s][1])) + stroke("M34 50 Q42 38 54 38", 5, shade(LEAF[s][0], 0.4)));

/** Màu biển và đất theo mùa. */
export const SEASON_LOOK: Record<Season, { sea: string; deep: string; wave: string; land: string; landD: string; sign: string }> = {
  spring: { sea: C.water, deep: C.waterD, wave: C.waterL, land: C.grass, landD: C.grassD, sign: "#e58a7b" },
  summer: { sea: C.teal, deep: C.tealD, wave: C.tealL, land: C.sand, landD: C.sandD, sign: C.amberL },
  autumn: { sea: "#358a9c", deep: C.waterD, wave: C.waterL, land: C.wood, landD: C.woodD, sign: C.rustL },
  winter: { sea: C.waterL, deep: "#358a9c", wave: C.cream, land: C.cream, landD: C.steelL, sign: C.waterL },
};

const icon = (b: string) => svg(64, 64, b);
const turn = (n: number, d: string) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${(360 / n) * i} 32 32)">${d}</g>`).join("");
export const SEASON_ICON: Record<Season, string> = {
  spring: icon(turn(5, form("M32 30 C20 22 22 6 32 4 C42 6 44 22 32 30Z", "#e58a7b", 4)) + dot(32, 32, 8, C.amberL, 4)),
  summer: icon(turn(8, form("M27 16 L32 3 L37 16Z", C.amberD, 3)) + dot(32, 32, 16, C.amberL, 4) + stroke("M23 30 Q25 22 33 21", 3, C.cream)),
  autumn: icon(form("M32 4 L38 16 L50 12 L48 26 L60 32 L46 40 L48 50 L36 46 L32 50 L28 46 L16 50 L18 40 L4 32 L16 26 L14 12 L26 16Z", C.rustL, 4, flat("M32 4 L38 16 L50 12 L48 26 L60 32 L46 40 L48 50 L36 46 L32 50Z", C.rust)) + stroke("M32 22 V61 M32 34 L22 28 M32 38 L42 30", 4)),
  winter: icon(turn(6, stroke("M32 32 V6 M24 12 L32 19 L40 12", 8.5) + stroke("M32 32 V6 M24 12 L32 19 L40 12", 3.5, C.waterL)) + dot(32, 32, 6, C.cream, 3)),
};
export const FOOD_ICON = icon(form("M12 16 V50 C12 60 52 60 52 50 V16Z", C.steelL, 4, flat("M34 18 H52 V50 C52 55 43 58 34 58Z", C.steel)) + form("M12 24 V44 C12 52 52 52 52 44 V24 C52 32 12 32 12 24Z", C.teal, 3.5) + form("M12 16 C12 6 52 6 52 16 S12 26 12 16Z", C.cream, 4) + form("M22 40 C28 33 38 34 41 40 L47 36 V45 L41 41 C37 47 27 47 22 40Z", C.amberL, 2.5));
export const JOB_ICON: Record<Job, string> = {
  fisher: icon(stroke("M20 6 V38 C20 58 48 58 48 38 V32", 10) + stroke("M20 6 V38 C20 58 48 58 48 38 V32", 4.5, C.steelL) + form("M40 38 L48 24 L56 38Z", C.steelL, 3.5) + dot(20, 9, 6, C.teal, 3.5)),
  digger: icon(limb("M46 8 L26 36", 6, C.wood, 4) + form("M12 32 L34 46 C32 58 14 64 8 56 C4 48 6 38 12 32Z", C.steelL, 4, flat("M22 40 L34 46 C32 58 14 64 8 56Z", C.steel)) + form("M38 4 L54 12 L50 18 L35 10Z", C.teal, 3.5)),
  builder: icon(limb("M16 56 L40 24", 7, C.wood, 4) + form("M22 12 L34 4 L58 22 L54 34 L44 34 L40 28Z", C.steelL, 4, flat("M40 28 L58 22 L54 34 L44 34Z", C.steel)) + form("M10 52 L18 48 L24 54 L16 62Z", C.teal, 3.5)),
};
export const BUILD_ICON: Record<BuildId, string> = {
  citadel: icon(place(citadelSVG("#f2b92c", 2), 8, 1, 48)), dock: icon(place(dockSVG, 2, 4, 60)), store: icon(place(storeSVG, 8, 2, 49)), wall: icon(at(2, 4, place(wallSVG, 0, 0, 60))),
};
