import { describe, expect, it } from "vitest";
import { FISH, MAX_ACTS, SEASONS, UPKEEP, type Job, type Season } from "../src/config";
import { nextQuestion, rand, RuleError, type Question } from "../src/engine";
import * as I from "../src/isle";
import { K, key, spots, type Tool } from "../src/isle-map";
import { isleViews } from "../src/isle-view";

const QS: Question[] = Array.from({ length: 12 }, (_, i) => ({ text: `Câu ${i}`, options: ["a", "b", "c", "d"], correct: i % 4, explain: "vì" }));
function room(mode: "team" | "solo", minutes: number, players: number, seed = 1) {
  const s = I.newGame(mode, minutes, seed);
  for (let i = 0; i < players; i++) I.join(s, String(1000 + i), `HS ${i}`);
  I.start(s);
  return s;
}
function reply(s: I.IsleState, p: I.Settler, ok = true) {
  nextQuestion(s, p, QS);
  const r = p.q!.perm.indexOf(QS[p.q!.qi].correct);
  return I.answer(s, p, p.q!.n, ok ? r : (r + 1) % 4, QS)!;
}
const land = (s: I.IsleState, team: number) => [...s.cells.values()].filter((c) => c[0] === team).length;
type Plan = (s: I.IsleState, p: I.Settler, i: number) => { job: Job; tool?: Tool };
/** Đội biết nhìn kho: thiếu ăn thì thêm người câu cá. */
const smart: Plan = (s, p, i) => {
  const x = I.isleOf(s, p), t = I.tally(s, x), poor = x.food < I.needOf(s, x, t) + 20;
  if (i % 3 === 0 || (poor && i % 3 === 1) || (poor && s.mode === "solo")) return { job: "fisher" };
  if (i % 3 === 1 || (s.mode === "solo" && rand(s) < 0.5)) return { job: "digger", tool: "land" };
  return { job: "builder", tool: t.dock < 3 ? "dock" : t.store < 2 ? "store" : rand(s) < 0.15 ? "wall" : "citadel" };
};
const only = (job: Job, tool: Tool): Plan => (s, p) => (I.isleOf(s, p).food < 25 ? { job: "fisher" } : { job, tool });
function simulate(mode: "team" | "solo", minutes: number, n: number, seed: number, plan: (team: number) => Plan) {
  const s = room(mode, minutes, n, seed);
  const next = new Map<string, number>(), seen: Season[] = [s.season];
  while (s.phase === "running") {
    I.advance(s, 0.5);
    if (seen.at(-1) !== s.season) seen.push(s.season);
    for (const p of Object.values(s.players)) {
      if (s.phase !== "running" || s.t < (next.get(p.id) ?? 0)) continue;
      const i = Number(p.id) - 1000, seat = mode === "team" ? Math.floor(i / s.teams.length) : i;
      const want = plan(s.teams.findIndex((x) => x.id === p.team))(s, p, seat);
      I.setJob(s, p, want.job);
      const r = reply(s, p, rand(s) < 0.72);
      next.set(p.id, s.t + r.wait + 10 + rand(s) * 8);
      if (want.tool && p.acts) try { I.act(s, p, want.tool); } catch (e) { if (!(e instanceof RuleError)) throw e; }
    }
  }
  return { s, seen };
}

describe("bản đồ", () => {
  it("toàn biển, mọi đội xuất phát với số ô bằng nhau và cách tâm như nhau", () => {
    for (const mode of ["team", "solo"] as const) {
      const s = room(mode, 15, 40);
      expect(new Set(s.teams.map((x) => land(s, x.id))).size).toBe(1);
      expect(s.cells.size).toBeLessThan((2 * s.R + 1) ** 2 / 4);
      for (const k of s.cells.keys()) expect(Math.max(...k.split(",").map((v) => Math.abs(Number(v))))).toBeLessThan(s.R);
    }
    const s = room("team", 15, 40);
    expect(new Set(s.teams.map((x) => Math.hypot(x.x, x.y))).size).toBe(1);
  });
  it("đất chạm rìa thì biển rộng ra", () => {
    const s = room("team", 15, 4), p = s.players["1000"], x = I.isleOf(s, p), R = s.R;
    p.job = "digger"; x.food = 999;
    for (let c = x.x - 2; Math.abs(c) < R; c--) { p.acts = 1; I.act(s, p, "land", c, x.y); }
    expect(s.R).toBeGreaterThan(R);
  });
  it("nối tới đảo hoang thì cả đảo về đội mình, đất đội khác thì không lấy được", () => {
    const s = room("team", 15, 4), p = s.players["1000"], x = I.isleOf(s, p);
    p.job = "digger"; x.food = 999;
    const wild = [...s.cells].filter(([, c]) => c[0] === 0).length;
    for (let i = x.y + 2; i < 0; i++) { p.acts = 1; I.act(s, p, "land", x.x, i); }
    expect([...s.cells].filter(([, c]) => c[0] === 0).length).toBeLessThan(wild);
    expect(I.tally(s, x).ruin).toBe(1);
    const foe = s.teams[1];
    p.acts = 1;
    expect(() => I.act(s, p, "land", foe.x + 1, foe.y)).toThrow(RuleError);
    expect(p.acts).toBe(1);
  });
});

describe("ba nghề", () => {
  it("ngư dân đúng thì có lương thực, thợ đúng thì có lượt, sai thì chỉ phải chờ", () => {
    const s = room("team", 15, 12), p = s.players["1000"], x = I.isleOf(s, p);
    p.job = "fisher";
    const f0 = x.food, r = reply(s, p);
    expect(x.food).toBe(f0 + r.gain);
    expect(SEASONS.spring.pool).toContain(r.fish);
    p.job = "digger";
    expect(reply(s, p).acts).toBe(1);
    const f1 = x.food, n = land(s, x.id);
    I.act(s, p, "land");
    expect(land(s, x.id)).toBeGreaterThan(n);
    expect(x.food).toBeLessThan(f1);
    const before = [x.food, p.acts, land(s, x.id)];
    expect(reply(s, p, false).wait).toBeGreaterThan(0);
    expect([x.food, p.acts, land(s, x.id)]).toEqual(before);
  });
  it("đầy lượt thì câu cá giúp đảo, không mất công", () => {
    const s = room("team", 15, 4), p = s.players["1000"];
    p.job = "builder"; p.acts = MAX_ACTS;
    expect(reply(s, p).fish).toBeDefined();
    expect(p.acts).toBe(MAX_ACTS);
  });
  it("sai nghề, hết lượt, thiếu lương thực, ô không hợp lệ hay dữ liệu lạ đều bị từ chối và không mất gì", () => {
    const s = room("team", 15, 4), p = s.players["1000"], x = I.isleOf(s, p);
    p.job = "digger";
    expect(() => I.act(s, p, "land")).toThrow(/trả lời đúng/);
    p.acts = 1;
    for (const bad of [() => I.act(s, p, "wall"), () => I.act(s, p, "land", 0.5, 1), () => I.act(s, p, "land", "a" as never, null as never), () => I.act(s, p, "toString" as never), () => I.act(s, p, "land", x.x, x.y)]) expect(bad).toThrow(RuleError);
    x.food = 0;
    expect(() => I.act(s, p, "land")).toThrow(/lương thực/);
    expect(p.acts).toBe(1);
    I.setJob(s, p, "constructor");
    expect(p.job).toBe("digger");
  });
  it("cả đội góp lượt thì thành lên cấp", () => {
    const s = room("team", 15, 8), p = s.players["1000"], x = I.isleOf(s, p);
    p.job = "builder"; x.food = 999;
    p.acts = 1;
    x.food = 999;
    const need = I.workNeed(s, x, 0);
    for (let i = 0; i < need; i++) { p.acts = 1; I.act(s, p, "citadel"); }
    expect(I.tally(s, x).level).toBe(1);
    // Đủ đất cho cấp 1 (9 ô, cần 4) và cấp 2 (cần 8), nhưng chưa đủ cho cấp 3 (cần 12).
    for (let i = I.workNeed(s, x, 1); i > 0; i--) { p.acts = 1; I.act(s, p, "citadel"); }
    p.acts = 1;
    expect(() => I.act(s, p, "citadel")).toThrow(/12 ô lành/);
  });
});

describe("bốn mùa", () => {
  it("mùa nào cũng có đủ bậc cá và tỉ lệ cộng đủ 100", () => {
    for (const r of Object.values(SEASONS)) {
      expect(Object.values(r.odds).reduce((a, b) => a + b)).toBe(100);
      for (const rarity of ["junk", "common", "rare", "legend"]) expect(r.pool.some((f) => FISH[f].rarity === rarity)).toBe(true);
    }
  });
  it("hết mùa thì đảo ăn, quay xúc xắc rồi mới đổi mùa, không trùng mùa vừa qua", () => {
    const s = room("team", 15, 8), x = s.teams[0], f = x.food;
    I.advance(s, s.seasonEnd - s.t);
    expect(x.food).toBe(f - Math.round(9 * UPKEEP));
    expect(s.roll).not.toBeNull();
    expect(s.season).toBe("spring");
    I.advance(s, 7);
    expect(s.roll).toBeNull();
    expect(s.season).not.toBe("spring");
  });
  it("thiếu ăn hay gặp bão thì ô bị hư chứ không mất, và tường che được bão", () => {
    const s = room("team", 15, 8), [a, b] = s.teams;
    a.food = 0;
    I.advance(s, s.seasonEnd - s.t);
    expect(I.tally(s, a).broken).toBeGreaterThan(0);
    expect(land(s, a.id)).toBe(9);
    s.roll = null; s.season = "summer"; s.seasonEnd = s.t + 100; s.gale = s.t + 5;
    for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) s.cells.set(key(b.x + i, b.y + j), [b.id, K.wall]);
    const broken = I.tally(s, b).broken;
    I.advance(s, 6);
    expect(s.gale).toBeNull();
    expect(I.tally(s, b).broken).toBe(broken);
    const p = I.members(s, a.id)[0];
    p.job = "digger"; p.acts = 1; a.food = 0;
    const n = I.tally(s, a).broken;
    I.act(s, p, "land"); // sửa ô hư không tốn lương thực
    expect(I.tally(s, a).broken).toBe(n - 1);
  });
  it("mùa đông lấp được ô cách bờ một ô", () => {
    const s = room("team", 15, 4), x = s.teams[0];
    const far = (r: number) => spots(s.cells, s.R, x.id, "land", r).some(([a, b]) => a === x.x + 3 && b === x.y);
    expect(far(SEASONS.spring.reach)).toBe(false);
    expect(far(SEASONS.winter.reach)).toBe(true);
  });
});

describe("cân bằng trên lớp giả lập", () => {
  it("chia đủ nghề thì hơn đội chỉ lấp đất, chỉ xây thành hoặc chỉ câu cá", () => {
    let wins = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const { s } = simulate("team", 15, 40, seed, (t) => [smart, only("digger", "land"), only("builder", "citadel"), (() => ({ job: "fisher" })) as Plan][t]);
      const first = I.teamRanks(s)[0].team;
      if (s.teams.indexOf(first) === 0) wins++;
    }
    expect(wins).toBeGreaterThanOrEqual(7);
  });
  it("trận 15 phút gặp ít nhất bốn mùa, mỗi em được từ 5 ô, bản đồ không vượt trần", () => {
    for (const [mode, n] of [["team", 40], ["team", 8], ["solo", 50]] as const) {
      const { s, seen } = simulate(mode, 15, n, 3, () => smart);
      expect(seen.length).toBeGreaterThanOrEqual(4);
      const each = [...s.cells.values()].filter((c) => c[0]).length / n;
      expect(each).toBeGreaterThan(5);
      expect(each).toBeLessThan(n === 40 ? 16 : 25);
      expect(s.R).toBeLessThanOrEqual(46);
    }
  }, 30000);
});

it("màn hình chiếu và bạn khác không thấy mã 4 số", () => {
  const s = room("team", 15, 8);
  const v = isleViews(s, { t: "tick", game: "isle", phase: "running", paused: false, mode: "team", left: 1, ev: [] }, "123456");
  for (const p of Object.values(s.players)) {
    expect(JSON.stringify(v.screen())).not.toContain(`"${p.id}"`);
    expect(JSON.stringify(v.student(s.players["1000"]))).not.toContain(`"${p.id}"`);
  }
});
it("vào trễ không làm điểm đội tụt", () => {
  const s = room("team", 15, 8);
  I.advance(s, 100);
  for (const x of s.teams) x.food = 100;
  const before = new Map(I.teamRanks(s).map((r) => [r.team.id, r.score]));
  const p = I.join(s, "9999", "Trễ");
  expect(I.scoreOf(s, I.isleOf(s, p))).toBe(before.get(p.team));
});
