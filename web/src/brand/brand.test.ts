import { expect, test } from "vitest";
import { FISH as RULES } from "../../../src/config";
import { avatarSVG, baseSVG, boatSVG, C, FISH, fishSVG, lakeBackSVG, HAIRS, ICONS2, lakeSceneSVG, mapSceneSVG, MOODS, OUTFITS, personSVG, POSES, raceSceneSVG, TEAM, TILES, tileSVG, BUILD_ICON, citadelSVG, dockSVG, FOOD_ICON, JOB_ICON, ruinSVG, SEASON_ICON, storeSVG, treeSVG } from ".";

const people = OUTFITS.flatMap((outfit) => HAIRS.flatMap((hair) => MOODS.flatMap((mood) => POSES.flatMap((pose) => [false, true].map((back) => personSVG({ color: TEAM.red, outfit, hair, mood, pose, back }))))));
const isle = [...[0, 1, 2, 3, 4, 5].map((n) => citadelSVG(TEAM.red, n)), dockSVG, storeSVG, ruinSVG, FOOD_ICON, ...(["spring", "summer", "autumn", "winter"] as const).flatMap((s) => [treeSVG(s), SEASON_ICON[s]]), ...Object.values(JOB_ICON), ...Object.values(BUILD_ICON)];
const items = [...isle, ...Object.keys(FISH).map(fishSVG), ...Object.values(ICONS2).map((i) => i.svg), ...TILES.map(tileSVG), ...Object.values(TEAM).flatMap((c) => [baseSVG(c), boatSVG(c, { outfit: "angler" }), avatarSVG({ color: c })])];
const scenes = [raceSceneSVG(), lakeSceneSVG(), lakeBackSVG(), mapSceneSVG()];

test("không hình nào có số hỏng hay giá trị thiếu", () => {
  for (const s of [...people, ...items, ...scenes]) expect(s).not.toMatch(/NaN|undefined|null/);
});
test("viền luôn là màu mực, vật thể không dùng chuyển màu hay làm mờ", () => {
  for (const s of [...people, ...items]) {
    expect(s).toContain(`<g stroke="${C.ink}"`);
    expect(s).not.toMatch(/Gradient|filter|#000\b|#fff\b|black|white/i);
  }
});
test("tên và độ hiếm của cá trong hình khớp với luật chơi", () => {
  const pick = (o: Record<string, { name: string; rarity: string }>) => Object.fromEntries(Object.entries(o).map(([k, f]) => [k, `${f.name} ${f.rarity}`]));
  expect(pick(FISH)).toEqual(pick(RULES));
});
