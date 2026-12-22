// Dữ liệu trò Câu cá gửi tới từng máy. Mã 4 số của học sinh không bao giờ có trong gói của màn hình chiếu hay bạn khác.
import * as F from "./fish";
import type { BaseWorld, FishScreenTick, FishTick } from "./protocol";

export function fishViews(s: F.FishState, world: BaseWorld, pin: string) {
  const ranks = F.playerRanks(s);
  const rankById = new Map(ranks.map((r) => [r.p.id, r.rank]));
  const teams = F.teamRanks(s);
  const secs = (until: number) => Math.max(0, Math.ceil(until - s.t));
  const w = { ...world, game: "fish" as const };
  return {
    student(p: F.Fisher): FishTick {
      const mine = teams.find((x) => x.team.id === p.team);
      return {
        ...w,
        me: {
          coins: p.coins, earned: p.earned, ok: p.ok, bad: p.bad, rank: rankById.get(p.id)!, of: ranks.length,
          color: p.color, rod: p.rod, bucket: p.bucket, bait: p.bait, tangled: secs(p.tangledUntil), lucky: F.isLucky(s, p), prices: { rod: F.priceOf(s, p, "rod"), bucket: F.priceOf(s, p, "bucket") }, caught: p.caught,
        },
        team: mine ? { id: mine.team.id, name: mine.team.name, rank: mine.rank, of: teams.length, score: mine.score, ready: secs(mine.team.ready) } : null,
        foes: mine ? teams.filter((x) => x !== mine).map(({ team, rank, score }) => ({ id: team.id, name: team.name, color: team.color, rank, score })) : [],
      };
    },
    screen(): FishScreenTick {
      const top = ranks.slice(0, 5).map(({ p, rank }) => ({ name: p.name, score: p.coins, color: p.color, rank }));
      return {
        ...w, pin, count: ranks.length, names: s.phase === "lobby" ? ranks.map((r) => r.p.name) : [],
        boats: s.mode === "team"
          ? teams.map(({ team, rank, score }) => ({ name: team.name, color: team.color, rank, score, rod: Math.max(0, ...F.members(s, team.id).map((p) => p.rod)) }))
          : ranks.slice(0, 5).map(({ p, rank }) => ({ name: p.name, color: p.color, rank, score: p.coins, rod: p.rod })),
        top, splash: s.splash.slice(-6),
      };
    },
    standings: () => (s.mode === "team" ? teams.map(({ team, rank, score }) => ({ name: team.name, color: team.color, rank, score }))
      : ranks.slice(0, 5).map(({ p, rank }) => ({ name: p.name, color: p.color, rank, score: p.coins }))),
    ranks,
  };
}
