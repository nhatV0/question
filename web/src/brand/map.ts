// Trò Bản đồ 2.5D: ô đất hình thoi 128 x 64, nhìn chéo từ trên. Vật thể đứng trên ô, đáy nằm ở tâm ô.
import { at, C, dot, flat, form, groundShadow, limb, LINE, rivets, shade, stroke, svg } from "./style";

export const TILE = { w: 128, h: 64, depth: 40 };
export const TILES = ["sand", "grass", "stone", "water", "road"] as const;
export type TileKind = (typeof TILES)[number];
const TOP: Record<TileKind, string> = { sand: C.sand, grass: C.grass, stone: C.steelL, water: C.water, road: C.sandD };
const DETAIL: Record<TileKind, string> = {
  sand: flat("M36 30 H52 V34 H36Z M74 44 H94 V48 H74Z M70 18 H80 V21 H70Z", C.sandD),
  grass: stroke("M38 34 L34 26 M38 34 L42 25 M84 44 L80 36 M84 44 L89 36 M74 20 L71 14 M74 20 L78 14", 3.5, C.grassD),
  stone: stroke("M32 32 L56 38 L72 28 M56 38 L62 52 M72 28 L92 34 M72 28 L66 14", 3.5, C.steel),
  water: stroke("M30 32 Q38 26 46 32 T62 32 M70 46 Q77 41 84 46 M70 20 Q78 14 86 20", 3.5, C.waterL),
  road: flat("M52 25 L62 20 L76 27 L66 32Z", C.sandL),
};
/** Mặt ô không viền mực để ghép liền nhau. Chỉ mép ngoài của mảnh đất mới có vách và viền: truyền left, right. */
export function tileBody(kind: TileKind, left = true, right = true): string {
  const d = TILE.depth, wet = kind === "water", l = wet ? C.waterD : kind === "stone" ? C.steelD : C.rust, r = wet ? shade(C.waterD, -0.25) : kind === "stone" ? shade(C.steelD, -0.3) : C.rustD;
  const wall = (p: string, fill: string, cap: string) => flat(p, fill) + (wet ? "" : flat(cap, shade(TOP[kind], -0.22)));
  return (left ? wall(`M0 32 L64 64 V${64 + d} L0 ${32 + d}Z`, l, "M0 32 L64 64 V74 L0 42Z") : "") + (right ? wall(`M128 32 L64 64 V${64 + d} L128 ${32 + d}Z`, r, "M128 32 L64 64 V74 L128 42Z") : "") +
    `<path d="M64 0 L128 32 L64 64 L0 32Z" fill="${TOP[kind]}" stroke="${TOP[kind]}" stroke-width="1.5"/>` + DETAIL[kind] +
    (left ? stroke(`M0 32 L64 64 M0 32 V${32 + d} L64 ${64 + d}`, 5) : "") + (right ? stroke(`M128 32 L64 64 M128 32 V${32 + d} L64 ${64 + d}`, 5) : "") + (left && right ? stroke(`M64 64 V${64 + d}`, 5) : "");
}
export const tileSVG = (kind: TileKind) => svg(136, 114, at(4, 4, tileBody(kind) + stroke("M0 32 L64 0 L128 32", 5)));

/** Căn cứ của một đội, 320 x 330. Cờ và mái mang màu đội, phần còn lại giữ màu sắt gỉ. */
export function baseSVG(color: string): string {
  const cd = shade(color, -0.3), cl = shade(color, 0.3);
  return svg(320, 340, groundShadow(160, 286, 142) + `
    ${stroke("M160 96 V12", 8)}${form("M164 14 C186 4 206 26 238 14 L226 34 L238 54 C206 64 186 44 164 54Z", color, LINE.part, flat("M226 34 L238 54 C206 64 186 44 164 54 V38 C186 32 204 46 226 34Z", cd))}
    ${form("M34 190 L160 253 V326 L34 263Z", C.rust, LINE.outer, flat("M34 240 L160 303 V326 L34 263Z", C.rustD))}
    ${form("M286 190 L160 253 V326 L286 263Z", C.rustD, LINE.outer, flat("M286 240 L160 303 V326 L286 263Z", shade(C.rustD, -0.25)))}
    ${form("M160 127 L286 190 L160 253 L34 190Z", C.steel, LINE.outer)}
    ${form("M88 128 L160 164 V232 L88 196Z", C.steelL, LINE.outer, flat("M88 176 L160 212 V232 L88 196Z", C.steel))}${form("M232 128 L160 164 V232 L232 196Z", C.steelD, LINE.outer, flat("M232 176 L160 212 V232 L232 196Z", shade(C.steelD, -0.25)))}
    ${form("M160 74 L246 126 L160 170 L74 126Z", color, LINE.outer, flat("M160 74 L246 126 L160 170Z", cd))}${stroke("M96 124 L150 91", 7, cl)}
    ${form("M104 162 L130 175 V194 L104 181Z", C.ink, LINE.part)}${flat("M110 169 L122 175 V180 L110 174Z", C.teal)}${form("M190 175 L216 162 V181 L190 194Z", C.ink, LINE.part)}${flat("M197 175 L209 169 V174 L197 180Z", C.teal)}
    ${form("M62 226 L108 249 V300 L62 277Z", C.rubber, LINE.part)}${stroke("M62 243 L108 266 M62 260 L108 283", 5, C.steel)}
    ${form("M198 256 L256 227 V252 L198 281Z", color, LINE.part, flat("M198 270 L256 241 V252 L198 281Z", cd))}${rivets([208, 262], [246, 243], [208, 272], [246, 253], [46, 208], [46, 250], [148, 260], [148, 304])}
    ${form("M20 196 L34 158 L48 204Z", C.steelL, LINE.part)}${form("M272 204 L286 158 L300 196Z", C.steelL, LINE.part)}`);
}
export const rockSVG = svg(160, 130, groundShadow(80, 112, 70) + form("M14 104 L26 58 L62 22 L104 18 L138 54 L148 102 L110 118 L48 118Z", C.steel, LINE.outer, flat("M14 104 L22 72 L60 88 L112 82 L144 84 L148 102 L110 118 L48 118Z", C.steelD) + flat("M26 58 L62 22 L104 18 L84 44 L46 54Z", C.steelL)) + stroke("M84 44 L92 66 L82 84 M92 66 L112 72", 4));
export const barrelSVG = svg(110, 140, groundShadow(55, 124, 46) + form("M14 30 V112 C14 132 96 132 96 112 V30Z", C.rust, LINE.outer, flat("M62 30 H96 V112 C96 122 80 128 62 128Z", C.rustD)) + stroke("M14 58 C14 74 96 74 96 58 M14 88 C14 104 96 104 96 88", 6) + form("M14 30 C14 12 96 12 96 30 S14 48 14 30Z", C.steel, LINE.outer) + dot(66, 30, 5, C.ink) + form("M30 72 L52 77 L50 96 L30 92Z", C.teal, LINE.detail));
export const boxSVG = svg(140, 150, groundShadow(70, 128, 58) + form("M14 46 L70 74 V136 L14 108Z", C.wood, LINE.outer) + form("M126 46 L70 74 V136 L126 108Z", C.woodD, LINE.outer) + form("M70 18 L126 46 L70 74 L14 46Z", C.teal, LINE.outer) + stroke("M70 18 V18 M42 32 L98 60 M98 32 L42 60", 5) + stroke("M22 60 L62 122 M118 60 L78 122", 6));
export const wallSVG = svg(170, 160, groundShadow(86, 138, 70) + form("M14 92 L30 40 L52 58 L66 22 L92 64 L112 44 L128 92 L156 106 V126 L128 146 L14 118Z", C.steel, LINE.outer, flat("M14 100 L128 126 L156 108 V126 L128 146 L14 118Z", C.steelD)) + form("M34 74 L78 84 V114 L34 104Z", C.rust, LINE.part) + form("M92 86 L122 94 V122 L92 114Z", C.tealD, LINE.part) + rivets([42, 82], [70, 89], [42, 98], [70, 105], [99, 95], [115, 114]) + stroke("M128 94 V144", 6));
export const cactusSVG = svg(130, 190, groundShadow(66, 172, 44) + limb("M66 168 V38 M66 116 H102 V78 M66 98 H30 V62", 26, C.cactus) + stroke("M58 160 V44 M24 90 V66", 5, "#6fae86") + stroke("M72 60 V72 M72 92 V104 M72 128 V140 M104 88 V96", 4) + form("M56 26 C50 12 62 6 66 14 C72 4 84 12 77 26Z", C.alert, LINE.detail));
export const bushSVG = svg(150, 110, groundShadow(75, 94, 62) + form("M16 92 C2 74 14 52 32 54 C32 30 58 20 74 34 C92 16 120 30 116 54 C138 52 146 76 134 92 C110 104 40 104 16 92Z", C.grass, LINE.outer, flat("M16 92 C8 82 9 72 12 66 C40 86 110 86 139 68 C142 76 140 86 134 92 C110 104 40 104 16 92Z", C.grassD)) + stroke("M40 60 Q46 46 58 46 M88 48 Q98 44 104 54", 5, "#b9cf74"));
/** Đạn sơn theo màu đội: trúng thì dính màu, không có máu hay vết thương. */
export const paintballSVG = (color: string) => svg(110, 64, form("M58 12 C36 14 18 22 6 32 C18 42 36 50 58 52Z", shade(color, 0.35), LINE.detail) + dot(74, 32, 22, color, LINE.part) + stroke("M62 30 Q64 20 74 19", 5, shade(color, 0.55)));
export const splatSVG = (color: string) => svg(170, 120, form("M84 12 C94 30 116 8 122 28 C126 42 156 36 154 56 C152 70 132 66 130 80 C126 100 100 88 92 106 C80 116 70 98 56 100 C36 102 40 82 24 76 C8 68 18 50 34 50 C36 30 54 40 62 26 C68 14 78 6 84 12Z", color, LINE.part) + stroke("M50 56 Q56 42 72 42", 6, shade(color, 0.5)) + dot(108, 64, 8, shade(color, -0.3)));
export const shieldBubbleSVG = svg(300, 380, `<ellipse cx="150" cy="190" rx="136" ry="172" fill="${C.teal}" opacity=".14" stroke="none"/><ellipse cx="150" cy="190" rx="136" ry="172" fill="none" stroke="${C.teal}" stroke-width="9"/>` + stroke("M50 128 Q68 74 112 50", 10, C.cream));
