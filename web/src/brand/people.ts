// Nhân vật dùng chung. Một khung người duy nhất: đổi tóc, đồ nghề, nét mặt, dáng và màu đội, không vẽ lại từ đầu.
import { at, C, dot, flat, form, groundShadow, limb, LINE, rivets, shade, stroke, svg } from "./style";

export const HAIRS = ["short", "tail", "curly", "bob"] as const;
export const OUTFITS = ["driver", "angler", "scout"] as const;
export const MOODS = ["calm", "happy", "oops", "dizzy"] as const;
export const POSES = ["stand", "runA", "runB", "cheer", "hold", "seat"] as const;
export type Person = {
  color: string;
  hair?: (typeof HAIRS)[number];
  outfit?: (typeof OUTFITS)[number];
  mood?: (typeof MOODS)[number];
  pose?: (typeof POSES)[number];
  skin?: 1 | 2 | 3;
  /** Nhìn từ sau lưng, cho nhân vật đi lên trên bản đồ. Hướng trái thì lật hình. */
  back?: boolean;
};
export const PERSON = { w: 260, h: 356, ground: 336 };

const HAIR_COLOR = { short: "#4a3226", tail: "#5b3420", curly: "#3b2a26", bob: "#6b4526" } as const;
const PANTS = "#5a4a40";

const goggles = (x: number, y: number) => stroke(`M${x - 58} ${y + 4} L${x + 58} ${y + 2}`, 13, C.rubber) +
  [-20, 21].map((d) => dot(x + d, y, 18, C.steelL, LINE.part) + dot(x + d, y, 10.5, C.teal, LINE.detail) + stroke(`M${x + d - 5} ${y + 1} Q${x + d - 4} ${y - 5} ${x + d + 2} ${y - 5}`, 3, C.cream)).join("");

function headBack(o: Required<Person>): string {
  const h = HAIR_COLOR[o.hair];
  if (o.hair === "tail") return form("M-52 -8 C-84 -26 -108 -4 -100 26 C-96 44 -84 52 -92 66 C-68 62 -54 40 -58 18Z", h, LINE.outer, flat("M-100 24 C-96 44 -84 52 -92 66 C-68 62 -54 40 -58 18 C-68 36 -84 38 -100 24Z", shade(h, -0.3)));
  if (o.hair === "bob") return form("M-64 -20 C-84 8 -84 36 -72 50 C-40 50 44 50 70 44 C80 26 72 0 62 -20Z", h);
  if (o.hair === "curly") return form("M-56 -30 C-82 -30 -88 -6 -76 4 C-90 16 -80 40 -62 38 C-56 50 -36 48 -34 36 L-30 -20Z M58 -26 C80 -26 86 -4 76 6 C84 20 74 34 60 32 L40 0Z", h);
  return "";
}
function hairFront(o: Required<Person>): string {
  const h = HAIR_COLOR[o.hair];
  if (o.back) return form("M-64 -10 C-66 -50 -30 -70 0 -70 C36 -70 66 -48 64 -8 C64 26 50 50 30 54 C20 46 -20 46 -30 54 C-52 46 -64 24 -64 -10Z", h, LINE.outer, flat("M-64 -8 C-62 24 -52 46 -30 54 C-20 46 20 46 30 54 C50 50 64 26 64 -8 C54 22 40 32 0 32 C-40 32 -56 18 -64 -8Z", shade(h, -0.28)));
  const side = { short: "M-60 -34 C-68 -8 -64 12 -52 18 L-44 -2 L-34 4 L-26 -34Z", tail: "M-60 -34 C-68 -4 -62 14 -50 16 C-38 4 -32 -14 -26 -34Z", curly: "M-60 -34 C-74 -16 -66 -2 -56 0 C-54 12 -40 12 -38 2 C-28 0 -26 -14 -26 -34Z", bob: "M-60 -34 C-76 4 -78 36 -70 50 C-52 52 -40 22 -28 -34Z" }[o.hair];
  const fringe = { short: "M-34 -40 L-22 -14 L-6 -28 L8 -12 L24 -28 L40 -14 L58 -30 L56 -44Z", tail: "M-34 -40 C-20 -10 10 -14 30 -30 C42 -20 54 -20 62 -26 L56 -44Z", curly: "M-34 -40 C-30 -18 -14 -14 -6 -22 C2 -10 18 -12 22 -22 C32 -10 50 -14 60 -26 L56 -44Z", bob: "M-34 -40 L-32 -14 C0 -8 36 -8 62 -16 L58 -44Z" }[o.hair];
  return form(side, h, LINE.part) + form(fringe, h, LINE.part);
}

function face(o: Required<Person>): string {
  const brow = (d: string) => stroke(d, 5.5);
  const cheeks = `<g opacity=".55">${dot(-12, 25, 8, C.blush)}${dot(51, 24, 7, C.blush)}</g>`;
  const eye = (x: number) => `<ellipse cx="${x}" cy="6" rx="7" ry="10.500" fill="${C.ink}" stroke="none"/>` + dot(x + 2.5, 2, 3, C.cream);
  if (o.mood === "happy") return cheeks + stroke("M-8 8 Q1 -7 10 8 M32 8 Q41 -7 50 8", 6.5) + form("M8 22 C16 25 30 25 38 21 C37 38 28 43 22 43 C15 42 9 36 8 22Z", C.ink, 5, flat("M14 36 C18 31 28 31 32 35 C28 41 18 41 14 36Z", C.alert));
  if (o.mood === "oops") return cheeks + eye(2) + eye(41) + brow("M-9 -9 L6 -14 M36 -14 L51 -9") + stroke("M12 34 Q17 27 22 33 T33 31", 5.5) + form("M68 -14 C76 -2 78 4 70 8 C62 6 62 -2 68 -14Z", C.waterL, LINE.detail);
  if (o.mood === "dizzy") return cheeks + stroke("M-6 -2 L9 13 M9 -2 L-6 13 M34 -2 L49 13 M49 -2 L34 13", 6) + form("M14 30 C14 24 30 24 30 30 C30 38 14 38 14 30Z", C.ink, 4);
  return cheeks + eye(2) + eye(41) + brow("M-8 -10 Q1 -15 9 -11 M34 -11 Q42 -15 50 -10") + stroke("M12 28 Q22 36 33 27", 5.5);
}

function hat(o: Required<Person>): string {
  if (o.outfit === "angler") {
    return form("M-104 -20 L-6 -108 Q2 -114 10 -108 L110 -18 C70 2 -62 2 -104 -20Z", C.sandL, LINE.outer,
      flat("M-104 -20 L-78 -43 C-30 -24 40 -24 84 -41 L110 -18 C70 2 -62 2 -104 -20Z", C.sandD) + stroke("M-50 -66 C-20 -56 26 -56 54 -66 M-28 -86 C-10 -80 14 -80 31 -86", 4, C.sandD))
      + (o.back ? "" : stroke("M-40 6 Q-34 60 14 70", 5, C.tealD));
  }
  const dome = "M-68 -20 C-74 -66 -38 -92 2 -92 C46 -92 78 -64 70 -20 C36 -32 -32 -34 -68 -20Z";
  if (o.outfit === "driver") {
    const flap = "M-68 -22 C-76 12 -68 38 -50 44 C-36 38 -32 6 -36 -28Z";
    return form(dome, C.rust, LINE.outer, flat("M-68 -20 C-71 -36 -70 -46 -66 -54 C-30 -46 40 -46 70 -52 C73 -42 73 -32 70 -20 C36 -32 -32 -34 -68 -20Z", C.rustD)) +
      stroke("M4 -88 V-56 M-44 -66 Q-30 -78 -16 -80", 5) + (o.back ? form("M-60 -30 C-70 10 -60 40 -40 46 H40 C60 40 70 10 60 -30Z", C.rust, LINE.outer, flat("M-64 10 C-62 30 -54 42 -40 46 H40 C54 42 62 30 64 10 C40 26 -40 26 -64 10Z", C.rustD)) + stroke("M-66 -26 Q0 -14 68 -26", 13, C.rubber) : form(flap, C.rust, LINE.part, flat("M-70 14 C-68 32 -60 41 -50 44 C-40 40 -36 24 -35 8 C-46 22 -58 24 -70 14Z", C.rustD)) + goggles(12, -40));
  }
  return form("M-26 -88 L-10 -110 L8 -92 L24 -110 L38 -84Z", C.steelL, LINE.part) + form(dome, o.color, LINE.outer, flat("M-68 -20 C-71 -36 -70 -46 -66 -54 C-30 -46 40 -46 70 -52 C73 -42 73 -32 70 -20 C36 -32 -32 -34 -68 -20Z", shade(o.color, -0.3))) +
    stroke("M-48 -62 Q-34 -78 -14 -81", 6, shade(o.color, 0.4)) + (o.back ? stroke("M-68 -22 Q0 -10 70 -22", 13, C.rubber) + rivets([-40, -46], [0, -50], [42, -46]) : goggles(12, -36));
}

const POSE: Record<(typeof POSES)[number], { near: string; far: string; nh: [number, number]; fh: [number, number]; legs?: [string, number, number, number][] }> = {
  stand: { near: "M98 190 Q78 208 82 232", nh: [83, 238], far: "M164 190 Q184 206 180 230", fh: [180, 236], legs: [["M148 244 V284", 150, 294, 0], ["M114 244 V284", 114, 294, 0]] },
  runA: { near: "M98 190 Q70 200 58 184", nh: [54, 180], far: "M164 190 Q192 204 204 182", fh: [207, 178], legs: [["M148 244 Q176 252 178 276", 182, 284, -14], ["M114 244 Q104 268 78 270", 66, 268, 62]] },
  runB: { near: "M98 190 Q104 222 136 212", nh: [142, 210], far: "M164 190 Q184 204 176 224", fh: [174, 228], legs: [["M148 244 Q136 268 112 268", 100, 268, 58], ["M114 244 Q140 256 146 280", 150, 290, -6]] },
  cheer: { near: "M96 194 Q52 190 36 150", nh: [33, 142], far: "M164 190 Q206 176 218 134", fh: [220, 126], legs: [["M148 244 V284", 150, 294, 0], ["M114 244 V284", 114, 294, 0]] },
  hold: { near: "M98 192 Q112 226 166 214", nh: [174, 212], far: "M164 190 Q188 200 196 196", fh: [200, 194], legs: [["M148 244 V284", 150, 294, 0], ["M114 244 V284", 114, 294, 0]] },
  seat: { near: "M98 192 Q112 226 166 214", nh: [174, 212], far: "M164 190 Q188 200 196 196", fh: [200, 194] },
};

/** Phần ruột, để ghép người vào thuyền hay xe. */
export function personBody(p: Person): string {
  const o: Required<Person> = { hair: "short", outfit: "driver", mood: "calm", pose: "stand", skin: 1, back: false, ...p };
  const skin = [C.skin1, C.skin2, C.skin3][o.skin - 1], c = o.color, cd = shade(c, -0.3);
  const P = POSE[o.pose];
  const boot = "M-18 -14 H14 C16 -4 32 -4 33 12 V17 H-18Z";
  const leg = ([d, x, y, r]: [string, number, number, number]) => limb(d, 22, PANTS) + at(x, y, form(boot, C.rust, LINE.part, flat("M-18 6 H33 V17 H-18Z", C.rustD)), r ? `rotate(${r})` : "");
  const hand = ([x, y]: [number, number]) => dot(x, y, 14, C.rubber, LINE.part);
  const near = limb(P.near, 20, c) + hand(P.nh);
  const torso = "M88 184 C88 168 102 162 130 162 C160 162 172 170 174 186 L180 246 C160 258 100 258 82 246Z";
  const strap = stroke("M100 168 L164 246", 13) + stroke("M100 168 L164 246", 6, C.rustL);
  const pack = form("M84 178 C84 168 94 164 104 164 H156 C168 164 176 168 176 178 V236 H84Z", C.rust, LINE.outer, flat("M84 214 H176 V236 H84Z", C.rustD)) + form("M94 180 H166 V204 H94Z", C.steel, LINE.part) + rivets([104, 192], [156, 192]) + stroke("M130 206 V224", 9) + stroke("M130 208 V222", 4, C.teal);
  const headXY = [122, 116] as const;
  const head = form("M-58 -6 C-58 -50 -30 -66 2 -66 C40 -66 62 -42 62 -4 C62 34 40 55 8 55 C-32 55 -58 34 -58 -6Z", skin, LINE.outer, flat("M-58 -4 C-58 34 -32 55 8 55 C40 55 62 34 62 -4 C60 28 38 43 10 43 C-24 43 -50 28 -58 -4Z", shade(skin, -0.18)));
  const ear = form("M-46 0 C-60 -4 -64 22 -46 22Z", skin, LINE.part);
  return `
    ${(P.legs ?? []).map(leg).join("")}
    ${limb(P.far, 20, cd)}${hand(P.fh)}
    ${o.outfit === "scout" && !o.back ? form("M94 172 C70 172 64 184 66 204 V232 C66 242 80 244 96 242Z", C.rust, LINE.outer, flat("M66 216 V232 C66 242 80 244 96 242 V216Z", C.rustD)) : ""}
    ${form(torso, c, LINE.outer, flat("M84 226 L82 246 C100 258 160 258 180 246 L178 224 C150 236 110 236 84 226Z", cd))}
    ${o.back ? (o.outfit === "scout" ? pack : stroke("M164 168 L100 246", 13) + stroke("M164 168 L100 246", 6, C.rustL)) : strap + form("M118 226 H142 V246 H118Z", C.teal, LINE.detail + 1)}
    ${o.pose === "cheer" ? "" : near}
    ${form("M80 172 C96 160 158 158 176 170 C180 180 176 188 168 190 C140 200 110 200 90 190 C80 186 78 180 80 172Z", shade(c, 0.3), LINE.part, flat("M79 178 C82 186 86 188 90 190 C110 200 140 200 168 190 C174 188 177 184 178 178 C150 188 108 188 79 178Z", c))}
    ${at(headXY[0], headXY[1], (o.back ? "" : headBack(o)) + (o.back ? form("M-46 0 C-66 -6 -68 22 -48 22Z M46 0 C66 -6 68 22 48 22Z", skin, LINE.part) : head) + (o.back && o.hair === "bob" ? form("M-64 -10 C-78 30 -74 56 -62 64 H62 C74 56 78 30 64 -10Z", HAIR_COLOR.bob) : "") + hairFront(o) + (o.back ? (o.hair === "tail" ? form("M-14 -10 C-14 22 -46 28 -92 34 C-84 66 -28 82 4 50 C20 34 20 8 15 -10Z", shade(HAIR_COLOR.tail, 0.14), LINE.part, flat("M-92 34 C-84 66 -28 82 4 50 C12 42 16 32 17 20 C0 52 -52 54 -92 34Z", HAIR_COLOR.tail)) + form("M-18 -18 H18 V-2 H-18Z", C.teal, LINE.part) : "") : ear + face(o)) + (o.outfit === "angler" ? at(0, -13, hat(o)) : hat(o)))}
    ${o.pose === "cheer" ? near : ""}
    ${o.mood === "dizzy" ? [[70, 26], [122, -6], [176, 22]].map(([x, y]) => at(x, y + 14, form("M0 -12 L4 -4 L12 -3 L6 3 L8 12 L0 7 L-8 12 L-6 3 L-12 -3 L-4 -4Z", C.amberL, LINE.detail))).join("") : ""}`;
}
export const personSVG = (p: Person, shadow = true) => svg(PERSON.w, PERSON.h, (shadow && p.pose !== "seat" ? groundShadow(130, PERSON.ground, 74) : "") + at(0, 26, personBody(p)));
/** Ảnh đại diện vuông cho bảng xếp hạng và màn hình chờ. */
export const avatarSVG = (p: Person) => svg(200, 200, `<rect x="6" y="6" width="188" height="188" rx="30" fill="${C.sandL}" stroke="none"/><svg x="6" y="6" width="188" height="188" viewBox="${p.outfit === "angler" ? "-4 -18 254 254" : "8 -6 236 236"}">${personBody({ ...p, pose: "stand" })}</svg><rect x="6" y="6" width="188" height="188" rx="30" fill="none" stroke-width="${LINE.outer}"/>`);
