// Dữ liệu trò Thế giới hậu tận thế gửi tới từng máy. Mỗi nhịp chỉ gửi những ô vừa đổi; cả bản đồ chỉ gửi khi mới vào.
import { BUILDS, type BuildId } from "./config";
import * as I from "./isle";
import { parse, type Tool } from "./isle-map";
import type { BaseWorld, IsleMap, IsleScreenTick, IsleTick, IsleWorld } from "./protocol";

export const isleMap = (s: I.IsleState): IsleMap => ({
  t: "map", R: s.R, cells: [...s.cells].flatMap(([k, c]) => [...parse(k), ...c]),
  homes: s.teams.map(({ id, name, color, x, y }) => ({ id, name, color, x, y })),
});

export function isleViews(s: I.IsleState, base: BaseWorld, pin: string) {
  const teams = I.teamRanks(s), ranks = I.playerRanks(s, teams);
  const rankById = new Map(ranks.map((r) => [r.p.id, r.rank]));
  const secs = (until: number) => Math.max(0, Math.ceil(until - s.t));
  const w: IsleWorld = {
    ...base, game: "isle", R: s.R, season: s.season, next: secs(s.seasonEnd), roll: s.roll && { season: s.roll.season, left: secs(s.roll.until) },
    gale: s.gale !== null && s.warned ? secs(s.gale) : null,
    // Ô bị xóa (em chơi cá nhân rời phòng) có loại 0.
    d: [...s.dirty].flatMap((k) => [...parse(k), ...(s.cells.get(k) ?? [0, 0])]),
  };
  const cache = new Map<number, Pick<IsleTick, "isle" | "foes">>();
  const isleView = (id: number) => {
    let v = cache.get(id);
    if (!v) {
      const r = teams.find((x) => x.team.id === id)!, m = I.members(s, id), x = r.team;
      const price = (t: Tool) => I.priceOf(s, x, t, r.tally);
      v = {
        isle: {
          id, name: x.name, color: x.color, rank: r.rank, of: teams.length, score: r.score, food: x.food, need: I.needOf(s, x, r.tally), ...r.tally,
          work: x.work, workNeed: I.workNeed(s, x, r.tally.level), landNeed: I.landNeed(s, x, r.tally.level), members: m.length,
          jobs: { fisher: m.filter((p) => p.job === "fisher").length, digger: m.filter((p) => p.job === "digger").length, builder: m.filter((p) => p.job === "builder").length },
          prices: { land: price("land"), ...(Object.fromEntries((Object.keys(BUILDS) as BuildId[]).map((b) => [b, price(b)])) as Record<BuildId, number>) },
        },
        foes: s.mode === "team" ? teams.filter((o) => o !== r).map(({ team, rank, score }) => ({ name: team.name, color: team.color, rank, score })) : [],
      };
      cache.set(id, v);
    }
    return v;
  };
  const row = ({ team, rank, score, tally }: (typeof teams)[number]) => ({ id: team.id, name: team.name, color: team.color, rank, score, land: tally.land, food: team.food, level: tally.level });
  return {
    student: (p: I.Settler): IsleTick => ({
      ...w, me: { coins: 0, earned: p.earned, ok: p.ok, bad: p.bad, rank: rankById.get(p.id)!, of: ranks.length, job: p.job, acts: p.acts, caught: p.caught }, ...isleView(p.team),
    }),
    screen: (): IsleScreenTick => ({
      ...w, pin, count: ranks.length, names: s.phase === "lobby" ? ranks.map((r) => r.p.name) : [], isles: teams.slice(0, 5).map(row),
      top: ranks.slice(0, 5).map(({ p, rank }) => { const x = I.isleOf(s, p); return { name: p.name, color: x.color, rank, score: s.mode === "team" ? p.earned : teams.find((r) => r.team === x)!.score }; }),
    }),
    standings: () => teams.slice(0, 5).map(row).map(({ name, color, rank, score }) => ({ name, color, rank, score })),
    ranks,
  };
}
