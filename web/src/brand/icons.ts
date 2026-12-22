// Biểu tượng cửa hàng cho trò 2 và 3, khung 64 x 64, nét 4 và 3 như ICONS của trò 1.
import { at, C, dot, flat, form, limb, stroke, svg } from "./style";
const icon = (b: string) => svg(64, 64, b);
const rod = (c: string, extra = "") => icon(limb("M10 56 Q36 38 52 8", 5, c, 3.4) + stroke("M52 8 Q58 22 54 38", 2.5) + form("M48 42 C48 34 60 34 60 42 C60 50 48 50 48 42Z", C.alert, 3) + dot(22, 48, 7, C.steelL, 4) + dot(22, 48, 2, C.ink) + extra);
export const ICONS2: Record<string, { name: string; svg: string }> = {
  rod1: { name: "Cần gỗ", svg: rod(C.wood) },
  rod2: { name: "Cần ống nước", svg: rod(C.teal) },
  rod3: { name: "Cần vàng", svg: rod(C.amber, form("M14 8 L17 15 L24 16 L19 21 L20 28 L14 25 L8 28 L9 21 L4 16 L11 15Z", C.amberL, 3)) },
  bait1: { name: "Mồi giun", svg: icon(limb("M12 46 C8 30 24 26 28 36 C32 48 46 46 44 32 C43 24 48 18 54 20", 8, "#e58a7b", 3.6) + stroke("M20 31 L18 37 M31 42 L36 39 M42 32 L47 32", 2.5) + dot(53, 19, 1.8, C.ink)) },
  bait2: { name: "Mồi tôm", svg: icon(form("M50 14 C24 8 8 24 12 42 C14 50 20 54 26 54 L30 46 C24 42 26 32 38 32 C48 32 54 24 50 14Z", C.alert, 4, flat("M12 42 C14 50 20 54 26 54 L30 46 C24 42 26 32 38 32 C46 32 52 26 51 18 C46 26 38 26 32 26 C20 28 18 38 20 46Z", "#c23a26")) + stroke("M34 12 L32 25 M22 18 L27 29 M13 30 L24 35", 3) + form("M26 52 L18 60 L30 60 L38 56 L30 48Z", C.amber, 3.5) + dot(44, 19, 2.6, C.ink) + stroke("M50 14 Q58 10 58 4 M50 16 Q60 18 62 14", 3)) },
  bait3: { name: "Mồi phát sáng", svg: icon(stroke("M32 4 V14", 4) + dot(32, 34, 19, C.teal, 4) + flat("M14 38 C18 48 46 48 50 38 C48 48 40 53 32 53 C24 53 16 48 14 38Z", C.tealD) + dot(32, 34, 19, "none", 4) + form("M32 22 L35.500 30 L44 31 L37.500 36.500 L39.500 45 L32 40.500 L24.500 45 L26.500 36.500 L20 31 L28.500 30Z", C.amberL, 3) + stroke("M4 34 H8 M56 34 H60 M11 14 L14 17 M53 14 L50 17", 4)) },
  tangle: { name: "Làm rối dây", svg: icon(limb("M8 14 C30 2 58 14 50 30 C42 46 10 40 14 26 C18 12 50 20 52 36 C54 50 30 52 26 42", 3, C.cream, 3) + form("M22 38 H32 V46 C32 52 38 54 41 49 L36 47 L46 41 L49 52 C44 62 22 60 22 48Z", C.steelL, 3.5) + dot(27, 38, 4, C.teal, 3)) },
  bucket: { name: "Xô cá", svg: icon(stroke("M12 24 Q32 -8 52 24", 4) + form("M22 24 C18 10 30 6 34 14 L40 8 L42 24Z", C.amber, 3.5) + form("M10 22 H54 L48 58 H16Z", C.steelL, 4, flat("M12 40 H51 L48 58 H16Z", C.steel)) + stroke("M10 22 H54", 6) + form("M24 34 H40 V46 H24Z", C.teal, 3.5)) },
  energy: { name: "Năng lượng", svg: icon(form("M24 4 H40 V12 H24Z", C.steelL, 4) + form("M12 12 H52 V60 H12Z", C.teal, 4, flat("M12 40 H52 V60 H12Z", C.tealD)) + form("M35 17 L20 38 H30 L26 55 L44 32 H34 L39 17Z", C.amberL, 3.5)) },
  paint: { name: "Đạn sơn", svg: icon(at(20, 40, dot(0, 0, 14, "#3b8eea", 4) + stroke("M-7 -1 Q-6 -7 0 -8", 3, C.cream)) + at(44, 42, dot(0, 0, 14, C.amber, 4) + stroke("M-7 -1 Q-6 -7 0 -8", 3, C.cream)) + at(32, 20, dot(0, 0, 14, "#e5484d", 4) + stroke("M-7 -1 Q-6 -7 0 -8", 3, C.cream))) },
  boots: { name: "Giày chạy nhanh", svg: icon(form("M20 10 H40 V32 C52 34 60 40 60 52 H20Z", C.rust, 4, flat("M20 40 H57 L60 52 H20Z", C.rustD)) + form("M18 50 H61 V58 H18Z", C.steelL, 4) + form("M18 8 H42 V18 H18Z", C.teal, 4) + stroke("M4 22 H12 M2 34 H12 M6 46 H12", 4)) },
  wall: { name: "Tường chắn", svg: icon(form("M6 56 V22 L16 12 L26 22 L36 12 L46 22 L58 14 V56Z", C.steel, 4, flat("M6 40 H58 V56 H6Z", C.steelD)) + form("M14 30 H32 V46 H14Z", C.rust, 3.5) + dot(19, 35, 1.8, C.ink) + dot(27, 41, 1.8, C.ink) + stroke("M42 30 V50 M50 30 V50", 4)) },
  flag: { name: "Chiếm cờ", svg: icon(stroke("M14 60 V6", 5) + form("M16 8 C28 2 38 16 56 8 L48 22 L56 36 C38 44 28 30 16 36Z", "#e5484d", 4, flat("M48 22 L56 36 C38 44 28 30 16 36 V26 C28 22 38 32 48 22Z", "#a03236")) + stroke("M6 60 H24", 5)) },
};
