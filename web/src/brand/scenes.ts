// Ba cảnh mẫu 1280 x 720 ghép từ đúng các hình trong bộ, để thấy ba trò đứng cạnh nhau vẫn là một nhà.
import { gateSVG, tankSVG } from "../art";
import { boatSVG, bobber, chestSVG, fishSVG, lilySVG, reedSVG } from "./lake";
import { barrelSVG, baseSVG, boxSVG, bushSVG, cactusSVG, paintballSVG, rockSVG, shieldBubbleSVG, splatSVG, tileBody, wallSVG, type TileKind } from "./map";
import { personBody, personSVG, type Person } from "./people";
import { at, C, dot, flat, form, place, stroke, svg, TEAM } from "./style";

/** Xe tăng có tài xế ló lên nắp tháp pháo. Khung 520 x 440. */
export const tankCrewSVG = (color: string, rider: Omit<Person, "color" | "pose">, engine = 0, treads = 0) =>
  svg(520, 440, at(190, 52, personBody({ ...rider, color, pose: "seat" }), "scale(.56)") + place(tankSVG({ color, engine, treads }), 0, 120, 520));

const SKY = ["#e2683c", "#f3a45a", "#fbdc9a"];
const sky = (id: string, h: number) => `<defs><linearGradient id="${id}" x2="0" y2="1">${SKY.map((c, i) => `<stop offset="${i / 2}" stop-color="${c}"/>`).join("")}</linearGradient></defs><rect width="1280" height="${h}" fill="url(#${id})" stroke="none"/>` +
  `<g opacity=".3">${dot(930, 170, 112, "#fff0c2")}</g>` + dot(930, 170, 72, "#fff0c2") + `<g fill="${C.cream}" opacity=".45" stroke="none">${[[90, 96, 190], [420, 60, 150], [600, 150, 230], [1060, 90, 170]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="13" rx="6.500"/><rect x="${x + w * 0.2}" y="${y - 11}" width="${w * 0.5}" height="13" rx="6.500"/>`).join("")}</g>`;
const mesa = (x: number, w: number, h: number, b: number, fill: string, top: string) => flat(`M${x} ${b} L${x + w * 0.1} ${b - h * 0.55} L${x + w * 0.2} ${b - h} H${x + w * 0.78} L${x + w * 0.85} ${b - h * 0.6} L${x + w} ${b}Z`, fill) + flat(`M${x + w * 0.2} ${b - h} H${x + w * 0.78} L${x + w * 0.8} ${b - h * 0.84} L${x + w * 0.62} ${b - h * 0.78} L${x + w * 0.44} ${b - h * 0.86} L${x + w * 0.17} ${b - h * 0.8}Z`, top);
const hills = (b: number) => mesa(-60, 300, 130, b, "#c9673f", "#dd8a55") + mesa(260, 250, 100, b, "#c9673f", "#dd8a55") + mesa(560, 330, 150, b, "#c9673f", "#dd8a55") + mesa(980, 360, 120, b, "#c9673f", "#dd8a55");

export const raceSceneSVG = () => svg(1280, 720, sky("troi1", 380) + hills(380) + `<rect y="380" width="1280" height="340" fill="${C.sand}" stroke="none"/><rect y="418" width="1280" height="246" fill="${C.sandD}" stroke="none"/>` + stroke("M0 418 H1280 M0 664 H1280", 6) + flat("M40 540 H120 V549 H40Z M240 540 H320 V549 H240Z M640 540 H720 V549 H640Z M1040 540 H1120 V549 H1040Z", C.sandL) +
  place(cactusSVG, 40, 250, 96) + place(cactusSVG, 1120, 262, 88) + place(gateSVG("start"), 180, 236, 260) + place(barrelSVG, 1010, 330, 70) + place(personSVG({ color: TEAM.yellow, hair: "curly", outfit: "scout", skin: 3, mood: "happy", pose: "cheer" }), 760, 246, 122) + place(personSVG({ color: TEAM.green, hair: "bob", outfit: "angler", mood: "happy", pose: "cheer" }), 870, 246, 122) +
  place(tankCrewSVG(TEAM.blue, { hair: "tail", skin: 2 }, 2), 520, 300, 330) + place(tankCrewSVG(TEAM.red, { hair: "short", mood: "happy" }, 6, 2), 130, 390, 370) + place(rockSVG, 1080, 590, 150) + place(boxSVG, 940, 560, 100));

export const lakeSceneSVG = () => svg(1280, 720, sky("troi2", 330) + hills(330) + flat("M0 330 H1280 V372 H0Z", C.sand) + stroke("M0 330 H1280", 5) +
  place(cactusSVG, 398, 232, 74) + place(rockSVG, 806, 276, 84) + flat("M0 366 H1280 V720 H0Z", C.water) + flat("M0 470 Q320 450 640 470 T1280 470 V720 H0Z", "#358a9c") + flat("M0 580 Q320 600 640 580 T1280 580 V720 H0Z", C.waterD) +
  form("M-10 690 Q120 640 300 676 T700 672 T1080 668 T1300 680 V740 H-10Z", C.sandD, 6) + stroke("M0 366 H1280", 6) + stroke("M40 388 Q60 380 80 388 T120 388 M560 392 Q580 384 600 392 T640 392 M980 386 Q1000 378 1020 386 T1060 386", 5, C.waterL) +
  place(boatSVG(TEAM.red, { hair: "short", outfit: "angler", mood: "happy" }, 2), 60, 158, 330) + place(boatSVG(TEAM.blue, { hair: "tail", outfit: "angler", skin: 2 }, 1), 480, 158, 330) + place(boatSVG(TEAM.green, { hair: "bob", outfit: "angler", mood: "oops" }, 0), 880, 158, 330) + flat("M0 352 Q40 342 80 352 T160 352 T240 352 T320 352 T400 352 T480 352 T560 352 T640 352 T720 352 T800 352 T880 352 T960 352 T1040 352 T1120 352 T1200 352 T1280 352 V384 H0Z", C.water) + stroke("M0 352 Q40 342 80 352 T160 352 T240 352 T320 352 T400 352 T480 352 T560 352 T640 352 T720 352 T800 352 T880 352 T960 352 T1040 352 T1120 352 T1200 352 T1280 352", 5) +
  [373, 793, 1193].map((x) => at(x, 356, bobber(0, 0), "scale(.62)")).join("") + place(fishSVG("ro"), 90, 420, 130) + place(fishSVG("koi"), 300, 480, 140) + place(fishSVG("chep"), 500, 410, 125, true) + place(fishSVG("tre"), 130, 560, 150, true) + place(fishSVG("noc"), 690, 480, 130) + place(fishSVG("rong"), 900, 540, 190, true) + place(fishSVG("may"), 480, 560, 160) + place(fishSVG("dien"), 1090, 420, 145) + place(fishSVG("loc"), 850, 410, 135) +
  place(chestSVG, 700, 612, 110) + place(fishSVG("giay"), 330, 624, 96) + place(reedSVG, 0, 270, 82) + place(reedSVG, 1206, 268, 80) + place(lilySVG, 400, 350, 74));

const MAP = ["ggssssgg", "ggsrrsgg", "ssswwsss", "srwwwwrs", "srwwwwrs", "ssswwsss", "ggsrrsgg", "ggssssgg"];
const KIND: Record<string, TileKind> = { g: "grass", s: "sand", r: "stone", w: "water" };
/** Tọa độ màn hình của tâm ô (i sang phải xuống, j sang trái xuống). */
const iso = (i: number, j: number): [number, number] => [640 + (i - j) * 72, 118 + (i + j) * 36];
/** Nền hồ không có thuyền và cá, cho trang web đặt vật thể chuyển động lên trên. Mặt nước ba lớp: 366, 470, 580. */
export const lakeBackSVG = () => svg(1280, 720, sky("troiho", 330) + hills(330) + flat("M0 330 H1280 V372 H0Z", C.sand) + stroke("M0 330 H1280", 5) +
  place(cactusSVG, 398, 232, 74) + place(rockSVG, 806, 276, 84) + place(cactusSVG, 1130, 240, 66) + flat("M0 366 H1280 V720 H0Z", C.water) + flat("M0 480 Q320 460 640 480 T1280 480 V720 H0Z", LAKE_MID) + flat("M0 580 Q320 600 640 580 T1280 580 V720 H0Z", C.waterD) + stroke("M0 366 H1280", 6) +
  place(reedSVG, 6, 290, 84) + place(reedSVG, 1196, 284, 88, true) + [[250, 400], [610, 396], [1010, 404], [120, 520], [760, 512], [1100, 528]].map(([x, y]) => stroke(`M${x} ${y} Q${x + 20} ${y - 8} ${x + 40} ${y} T${x + 80} ${y}`, 5, C.waterL)).join(""));
export const LAKE_MID = "#358a9c";

export const mapSceneSVG = () => {
  const n = MAP.length;
  const ground = MAP.flatMap((row, j) => [...row].map((k, i) => { const [x, y] = iso(i, j); return { z: i + j, s: at(x - 72, y - 36, tileBody(KIND[k], j === n - 1, i === n - 1), "scale(1.125)") }; })).sort((a, b) => a.z - b.z).map((o) => o.s).join("");
  const put = (art: string, i: number, j: number, w: number, foot: number, flip = false) => { const [x, y] = iso(i, j); return { z: i + j, s: place(art, x - w / 2, y - foot * w, w, flip) }; };
  const who = (p: Person, i: number, j: number, flip = false) => put(personSVG(p), i, j, 88, 336 / 260, flip);
  const things = [
    put(baseSVG(TEAM.red), 0.5, 0.5, 190, 0.8), put(baseSVG(TEAM.blue), 6.5, 0.5, 190, 0.8), put(baseSVG(TEAM.yellow), 0.5, 6.5, 190, 0.8), put(baseSVG(TEAM.green), 6.5, 6.5, 190, 0.8),
    put(rockSVG, 3, 1, 84, 0.68), put(wallSVG, 3.1, 6, 96, 0.8), put(boxSVG, 6, 3, 70, 0.9), put(barrelSVG, 0.7, 4, 54, 1.08), put(cactusSVG, 4, 0.6, 62, 1.3), put(bushSVG, 5.9, 4.4, 82, 0.6), put(cactusSVG, 2, 3, 54, 1.3),
    who({ color: TEAM.red, outfit: "scout", hair: "short", pose: "runA" }, 2.3, 1.2), who({ color: TEAM.blue, outfit: "scout", hair: "tail", skin: 2, pose: "runA" }, 5.9, 2.1, true), who({ color: TEAM.yellow, outfit: "scout", hair: "curly", skin: 3, pose: "runB", back: true }, 2.3, 5.3), who({ color: TEAM.green, outfit: "scout", hair: "bob", mood: "dizzy" }, 4.9, 6, true),
    who({ color: TEAM.red, outfit: "scout", hair: "tail", pose: "hold" }, 0.7, 2.6), { ...put(shieldBubbleSVG, 0.7, 2.6, 112, 1.18), z: 3.31 },
    put(splatSVG(TEAM.blue), 4.4, 1.3, 70, 0.4), put(paintballSVG(TEAM.yellow), 3.4, 5.1, 52, 0.9), put(lilySVG, 3, 4, 70, 0.2),
  ].sort((a, b) => a.z - b.z).map((o) => o.s).join("");
  const wave = [[70, 120], [150, 560], [1090, 110], [1120, 590], [40, 360], [1190, 350], [330, 70], [900, 660]].map(([x, y]) => stroke(`M${x} ${y} Q${x + 12} ${y - 8} ${x + 24} ${y} T${x + 48} ${y}`, 5, C.water)).join("");
  return svg(1280, 720, `<rect width="1280" height="720" fill="${C.waterD}" stroke="none"/>` + wave + ground + things);
};
