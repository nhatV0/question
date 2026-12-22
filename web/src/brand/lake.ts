// Trò Câu cá: hồ ốc đảo giữa sa mạc. Thuyền ghép từ sắt vụn, cá tròn trịa, cùng nét và màu với trò 1.
import { personBody, type Person } from "./people";
import { at, C, dot, flat, form, limb, LINE, rivets, shade, stroke, svg } from "./style";

export type Rarity = "common" | "rare" | "legend" | "junk";
export const RARITY: Record<Rarity, { name: string; color: string; stars: number }> = {
  common: { name: "Thường", color: C.steelL, stars: 1 },
  rare: { name: "Hiếm", color: C.teal, stars: 2 },
  legend: { name: "Huyền thoại", color: C.amber, stars: 3 },
  junk: { name: "Vớt nhầm", color: C.mudL, stars: 0 },
};

const eye = (x: number, y: number, r = 15) => dot(x, y, r, C.cream, LINE.part) + dot(x + r * 0.24, y + 1, r * 0.56, C.ink) + dot(x + r * 0.42, y - r * 0.24, r * 0.2, C.cream);
const smile = (x: number, y: number) => stroke(`M${x} ${y} Q${x - 8} ${y + 9} ${x - 19} ${y + 5}`, 5);
const scales = (pts: [number, number][], color: string) => pts.map(([x, y]) => stroke(`M${x} ${y - 9} Q${x - 11} ${y} ${x} ${y + 9}`, 4, color)).join("");
/** Thân cá: tô, bụng sáng, lưng tối, viền. Mọi con đều nhìn sang phải trong khung 240 x 160. */
const body = (d: string, fill: string, belly: string, bellyD: string, inside = "") => form(d, fill, LINE.outer, flat(bellyD, belly) + inside);

const ROUND = "M46 84 C58 44 104 26 146 32 C190 38 216 62 218 86 C214 112 184 132 142 134 C100 136 60 120 46 84Z";
const ROUND_B = "M52 98 C84 112 166 116 217 92 C210 114 184 132 142 134 C102 136 66 122 52 98Z";
const LONG = "M40 88 C62 58 116 46 160 52 C200 56 226 72 228 90 C222 110 192 122 152 124 C108 126 64 118 40 88Z";
const LONG_B = "M50 98 C96 110 176 112 227 95 C218 112 192 122 152 124 C112 126 72 120 50 98Z";

export const FISH: Record<string, { name: string; rarity: Rarity; art: () => string }> = {
  ro: { name: "Cá rô", rarity: "common", art: () => {
    const c = "#8a9a4a";
    return form("M54 84 L14 48 C8 74 8 96 14 122Z", shade(c, -0.25), LINE.outer) + form("M88 42 L96 14 L112 26 L124 8 L138 22 L152 12 L160 38Z", shade(c, -0.25), LINE.part) +
      body(ROUND, c, "#dcd596", ROUND_B, stroke("M92 42 V84 M116 36 V88 M140 34 V86", 9, shade(c, -0.25))) + form("M112 92 C96 96 92 112 100 122 C116 120 128 108 130 96Z", shade(c, -0.25), LINE.part) + eye(180, 70) + smile(208, 98);
  } },
  chep: { name: "Cá chép", rarity: "common", art: () => {
    const c = C.amber;
    return form("M54 84 C36 60 20 46 8 44 C18 68 18 100 8 124 C24 120 40 106 54 84Z", C.amberD, LINE.outer) + form("M82 44 C96 14 136 10 164 36Z", C.amberD, LINE.part) +
      body(ROUND, c, C.cream, ROUND_B, scales([[88, 70], [112, 60], [112, 84], [136, 52], [136, 76], [90, 92]], C.amberD)) + form("M116 98 C100 104 98 120 108 128 C122 126 134 114 134 102Z", C.amberD, LINE.part) + eye(180, 70) + smile(208, 98) + stroke("M212 98 Q220 108 214 118", 5);
  } },
  tre: { name: "Cá trê", rarity: "common", art: () => {
    const c = C.steelD;
    return form("M52 86 C34 58 16 58 10 66 C16 82 16 94 10 110 C20 118 38 114 52 86Z", shade(c, -0.25), LINE.outer) + form("M78 60 C96 36 140 36 158 54Z", shade(c, -0.25), LINE.part) +
      body(LONG, c, C.steelL, LONG_B) + form("M130 100 C112 104 108 120 118 130 C134 128 146 116 146 104Z", shade(c, -0.25), LINE.part) + eye(188, 74, 12) + smile(214, 98) + stroke("M216 92 Q236 90 232 66 M214 100 Q236 112 230 134 M206 106 Q214 128 200 144", 5);
  } },
  loc: { name: "Cá lóc", rarity: "common", art: () => {
    const c = "#6b6a45";
    return form("M50 88 C36 62 22 58 12 58 C8 80 8 98 12 118 C24 118 38 112 50 88Z", shade(c, -0.3), LINE.outer) + form("M72 62 C84 30 150 28 172 54Z", shade(c, -0.3), LINE.part) + form("M76 114 C88 138 128 142 142 122Z", shade(c, -0.3), LINE.part) +
      body(LONG, c, "#d8cf9c", LONG_B, [80, 108, 136, 162].map((x) => dot(x, 80, 9, C.ink)).join("")) + form("M158 96 C144 100 140 114 148 122 C162 120 170 110 170 100Z", shade(c, -0.3), LINE.part) + eye(194, 74, 12) + stroke("M226 94 L200 100", 5) + flat("M216 96 L212 106 L207 98Z", C.cream);
  } },
  noc: { name: "Cá nóc", rarity: "rare", art: () => {
    const sp = [[70, 40, -140], [98, 20, -115], [132, 14, -92], [166, 24, -65], [66, 122, 145], [98, 142, 115], [132, 148, 90], [166, 138, 62], [54, 80, 180]].map(([x, y, a]) => at(x, y, form("M-6 -9 L16 0 L-6 9Z", C.amberL, LINE.part), `rotate(${a})`)).join("");
    return at(20, 10, at(-22, 0, form("M58 82 L20 58 C14 74 14 92 20 108Z", C.amberD, LINE.part)) + sp + body("M60 82 C60 44 90 22 132 22 C176 22 206 48 206 82 C206 116 176 142 132 142 C90 142 60 118 60 82Z", C.amberL, C.cream, "M64 98 C98 114 170 114 203 98 C194 124 168 142 132 142 C98 142 72 126 64 98Z", dot(96, 56, 9, C.rustL) + dot(122, 42, 7, C.rustL) + dot(118, 70, 8, C.rustL) + dot(88, 82, 6, C.rustL)) +
      form("M112 92 C96 88 84 98 88 112 C102 118 116 110 118 100Z", C.amberD, LINE.part) + eye(166, 66, 17) + form("M190 92 C200 86 212 92 208 100 C204 108 192 108 188 100Z", C.blush, LINE.detail), "scale(.88)");
  } },
  koi: { name: "Cá koi", rarity: "rare", art: () => form("M54 84 C34 48 14 36 4 40 C16 62 20 78 12 86 C20 96 14 112 4 128 C22 132 40 116 54 84Z", C.alert, LINE.outer) + form("M86 44 C102 8 146 12 160 36Z", C.cream, LINE.part) +
    body(ROUND, C.cream, "#f3dcb8", ROUND_B, flat("M66 54 C92 28 128 30 126 58 C124 84 92 88 74 78 C62 72 60 62 66 54Z M150 32 C186 34 204 50 204 62 C186 74 160 66 154 52Z M132 92 C150 84 164 96 156 110 C144 118 128 106 132 92Z", C.alert)) + form("M112 98 C90 104 84 124 96 136 C116 134 130 116 130 102Z", C.cream, LINE.part) + eye(182, 76) + smile(208, 100) + stroke("M212 100 Q222 110 216 122", 5) },
  dien: { name: "Lươn điện", rarity: "rare", art: () => {
    const d = "M22 116 C44 140 74 132 90 104 C106 74 128 60 156 66 C172 70 184 72 200 70", d2 = C.waterD;
    return form("M80 104 C80 56 112 18 160 34 L168 60Z", C.teal, LINE.part) + limb(d, 34, d2) + stroke("M36 130 C60 138 80 128 98 104 C112 82 130 72 156 78", 8, C.waterL) +
      form("M160 48 C190 36 226 48 230 72 C228 94 196 102 164 92 C156 78 154 62 160 48Z", d2, LINE.outer, flat("M160 80 C186 88 212 86 229 76 C224 94 196 102 164 92Z", C.waterL)) + flat("M146 50 L168 52 V88 L146 80Z", d2) + eye(194, 62, 12) + smile(222, 82) +
      form("M50 44 L32 76 H46 L38 100 L68 64 H52 L62 44Z", C.amberL, LINE.detail) + form("M140 100 L128 122 H138 L132 144 L156 114 H144 L150 100Z", C.amberL, LINE.detail);
  } },
  rong: { name: "Cá rồng vàng", rarity: "legend", art: () => form("M46 88 C32 54 16 48 6 50 C14 76 14 100 6 126 C20 128 36 118 46 88Z", C.alert, LINE.outer) + form("M62 66 C66 30 128 16 168 48Z", C.alert, LINE.part) + form("M68 112 C80 150 136 152 152 122Z", C.alert, LINE.part) +
    body("M40 88 C62 56 116 44 160 46 C194 46 216 58 226 64 C230 92 208 122 152 124 C108 126 64 118 40 88Z", C.amber, C.amberL, "M50 98 C96 112 170 108 225 78 C220 102 200 122 152 124 C112 126 72 120 50 98Z", scales([[82, 82], [82, 104], [104, 70], [104, 92], [126, 62], [126, 84], [126, 106], [148, 74], [148, 96]], C.amberD)) + form("M156 96 C142 102 138 120 148 130 C164 126 172 112 170 100Z", C.alert, LINE.part) + eye(188, 72) + stroke("M226 66 Q216 92 200 96", 5) + stroke("M220 88 Q238 96 232 118 M210 98 Q222 114 212 132", 5) + form("M160 46 L164 18 L176 32 L186 12 L194 32 L208 22 L206 52Z", C.amberL, LINE.part) + dot(186, 36, 4, C.teal) },
  may: { name: "Cá máy", rarity: "legend", art: () => form("M54 86 L20 46 L10 60 L22 76 L8 88 L22 98 L10 116 L22 128Z", C.steelL, LINE.outer) + form("M84 44 L92 16 L114 26 L128 10 L142 26 L160 18 L164 38Z", C.rust, LINE.part) +
    body("M48 84 L76 46 L124 32 L176 38 L212 64 L218 88 L190 120 L138 134 L80 124Z", C.rust, C.rustD, "M52 92 L218 92 L190 120 L138 134 L80 124Z") + form("M88 56 L134 46 L138 86 L92 88Z", C.steel, LINE.part) + form("M94 98 L150 96 L146 124 L102 120Z", C.teal, LINE.part) + stroke("M112 98 V120 M130 98 V122", 4) + rivets([97, 64], [127, 57], [100, 80], [130, 78], [168, 104], [186, 98], [70, 74], [68, 96]) +
    dot(178, 70, 20, C.steelL, LINE.part) + dot(178, 70, 12, C.teal, LINE.detail) + stroke("M172 70 Q173 63 180 63", 4, C.cream) + stroke("M216 90 L184 98", 5) + flat("M210 92 L206 102 L201 94Z M198 95 L194 105 L189 97Z", C.cream) + stroke("M150 32 V16", 6) + dot(150, 12, 7, C.alert, LINE.detail) },
  giay: { name: "Giày rách", rarity: "junk", art: () => form("M54 22 L128 18 L132 76 C160 82 208 86 212 116 V130 H52 C46 100 46 60 54 22Z", C.mud, LINE.outer, flat("M50 104 C100 112 170 104 210 110 L212 130 H52Z", C.rubber)) + form("M46 120 H216 V140 H46Z", C.steelD, LINE.part) + form("M50 16 L130 12 L132 34 L52 38Z", C.mudL, LINE.part) + stroke("M118 52 L142 46 M122 66 L148 60 M130 78 L154 72", 6, C.sandL) + form("M206 104 L228 96 L222 118Z", C.cream, LINE.detail) + form("M72 62 L98 58 L102 84 L76 86Z", C.teal, LINE.detail) + stroke("M70 70 L64 72 M103 66 L109 64 M78 88 L77 95 M96 56 L95 50", 4) + stroke("M160 128 L166 116 L174 128", 5) },
};
export type FishId = keyof typeof FISH;
export const fishSVG = (id: string) => svg(240, 160, FISH[id].art());

/** Thuyền sắt vụn, khung 560 x 400, mặt nước ở y = 326. Người ngồi vẽ kèm để không lệch chỗ. */
export function boatSVG(color: string, rider?: Omit<Person, "color" | "pose">, rod = 0, line = true): string {
  const c = color, cd = shade(color, -0.3);
  const hull = "M38 214 L20 142 L96 150 H420 L502 122 C496 170 470 214 430 214Z";
  return svg(560, 400, `
    ${at(0, 140, `
      ${at(6, 26, `${form("M6 92 H48 V126 H6Z", C.steel, LINE.part, flat("M6 110 H48 V126 H6Z", C.steelD))}${form("M0 76 H42 V96 H0Z", C.teal, LINE.part)}${stroke("M42 86 L78 70", 9)}${stroke("M12 76 V60", 7)}`)}
      ${stroke("M88 150 V4", 7)}${form("M90 6 C70 -4 52 18 22 6 L34 26 L22 44 C52 54 74 34 90 44Z", c, LINE.part, flat("M34 26 L22 44 C52 54 74 34 90 44 V30 C70 26 54 40 34 26Z", cd))}`)}
    ${rider ? at(186, 56, personBody({ ...rider, color, pose: "seat" })) + rodInHand(360, 268, rod, line) : ""}
    ${at(0, 140, `
      ${at(-272, 20, form("M388 128 L394 92 H446 L452 128Z", C.steelL, LINE.part, flat("M391 112 L388 128 H452 L449 112Z", C.steel)) + stroke("M396 94 Q420 58 444 94", 5))}
      ${form(hull, C.rust, LINE.outer, flat("M30 184 C160 196 340 196 480 184 C466 204 450 214 430 214 H38Z", C.rustD))}
      ${form("M118 152 H262 L256 194 H126Z", c, LINE.part, flat("M121 176 L126 194 H256 L259 176Z", cd))}${form("M282 154 L346 152 L350 190 L288 194Z", C.steel, LINE.part, flat("M286 178 L288 194 L350 190 L348 175Z", C.steelD))}
      ${rivets([130, 162], [250, 162], [136, 186], [246, 186], [292, 162], [338, 160], [296, 186], [342, 182])}
      ${stroke("M16 142 L96 150 H420 L504 122", 14)}${stroke("M22 143 L96 150 H420 L498 124", 5, C.steelL)}
      ${dot(76, 180, 24, C.rubber, LINE.part)}${dot(76, 180, 10, C.rust, LINE.part)}${dot(390, 182, 24, C.rubber, LINE.part)}${dot(390, 182, 10, C.rust, LINE.part)}
      ${dot(462, 158, 9, C.amberL, LINE.part)}`)}`);
}
const RODS = [C.wood, C.teal, C.amber];
/** Cần câu 3 bậc: gỗ, ống nước, vàng. */
const rodInHand = (x: number, y: number, tier: number, line: boolean) => {
  const c = RODS[tier] ?? RODS[0];
  return limb(`M${x - 28} ${y + 22} L${x} ${y} Q${x + 80} ${y - 74} ${x + 150} ${y - 182}`, 7, c, 5) + (tier ? [0.32, 0.66].map((t) => { const a = (1 - t) ** 2, b = 2 * t * (1 - t), d = t * t; return dot(a * x + b * (x + 80) + d * (x + 150), a * y + b * (y - 74) + d * (y - 182), 6, C.steelL, 4); }).join("") : "") +
    dot(x + 6, y + 8, 13, C.steelL, LINE.part) + dot(x + 6, y + 8, 4, C.ink) + dot(x - 6, y + 3, 13, C.rubber, LINE.part) + (line ? stroke(`M${x + 150} ${y - 182} Q${x + 176} ${y - 40} ${x + 172} ${y + 86}`, 3, C.cream) + bobber(x + 172, y + 88) : "");
};
export const bobber = (x: number, y: number) => at(x, y, stroke("M0 -20 V20", 5) + form("M-13 0 C-13 -18 13 -18 13 0Z", C.alert, LINE.detail) + form("M-13 0 C-13 18 13 18 13 0Z", C.cream, LINE.detail));

export const chestSVG = svg(240, 180, form("M24 84 H216 V164 H24Z", C.wood, LINE.outer, flat("M24 130 H216 V164 H24Z", C.woodD)) + form("M18 84 C18 34 50 18 120 18 S222 34 222 84Z", C.wood, LINE.outer, flat("M18 84 C18 72 20 62 24 54 C80 66 160 66 216 54 C220 62 222 72 222 84Z", C.woodD)) + form("M54 22 L78 18 V164 H52Z", C.steelL, LINE.part) + form("M162 18 L186 22 L188 164 H162Z", C.steelL, LINE.part) + rivets([65, 44], [175, 44], [65, 104], [175, 104], [65, 148], [175, 148]) + stroke("M18 84 H222", 8) + form("M100 70 H140 V112 C140 120 100 120 100 112Z", C.teal, LINE.part) + dot(120, 88, 6, C.ink) + stroke("M120 90 V102", 5));
export const reedSVG = svg(160, 206, limb("M50 194 Q44 120 60 52", 8, C.grassD, 5) + limb("M84 194 Q90 110 84 34", 8, C.grassD, 5) + limb("M112 194 Q124 140 118 82", 8, C.grassD, 5) + form("M50 60 C50 20 72 20 72 56 C72 72 50 74 50 60Z", C.mud, LINE.part) + form("M73 44 C71 2 95 2 96 42 C96 58 74 58 73 44Z", C.mud, LINE.part) + form("M107 92 C105 54 128 54 129 90 C129 104 108 106 107 92Z", C.mud, LINE.part) + form("M64 194 C40 166 26 140 10 124 C14 156 28 180 44 194Z M96 194 C114 164 132 146 152 134 C148 164 134 182 120 194Z", C.grass, LINE.part));
export const lilySVG = svg(200, 80, form("M12 46 C12 22 56 10 104 12 C150 14 188 26 188 46 C188 64 148 72 100 72 C52 72 12 66 12 46Z", C.cactus, LINE.part, flat("M12 48 C40 62 160 62 188 48 C186 64 148 72 100 72 C52 72 14 66 12 48Z", shade(C.cactus, -0.25))) + stroke("M100 42 L60 26 M100 42 L46 48 M100 42 L150 28 M100 42 L158 50", 4) + form("M84 40 C74 26 82 14 92 20 C94 6 108 6 110 20 C122 14 128 28 118 40 C108 48 94 48 84 40Z", C.cream, LINE.detail) + dot(101, 32, 6, C.amberL));
