import { describe, expect, it } from "vitest";
import { BAIT_CASTS, BUCKET, FISH, MINUTES, RODS, TANGLE } from "../src/config";
import { rand, RuleError, nextQuestion, type Question } from "../src/engine";
import * as F from "../src/fish";
import { fishViews } from "../src/fish-view";

const QS: Question[] = Array.from({ length: 12 }, (_, i) => ({ text: `Câu ${i}`, options: ["a", "b", "c", "d"], correct: i % 4, explain: "vì" }));
function room(mode: "team" | "solo", minutes: number, players: number, seed = 1) {
  const s = F.newGame(mode, minutes, seed);
  for (let i = 0; i < players; i++) F.join(s, String(1000 + i), `HS ${i}`);
  F.start(s);
  return s;
}
function reply(s: F.FishState, p: F.Fisher, ok: boolean) {
  nextQuestion(s, p, QS);
  const r = p.q!.perm.indexOf(QS[p.q!.qi].correct);
  return F.answer(s, p, p.q!.n, ok ? r : (r + 1) % 4, QS);
}
/** Lớp giả lập. Mỗi em có tỉ lệ đúng riêng từ 50% tới 95%; `buyer` cho biết em nào chịu mua đồ. */
function simulate(mode: "team" | "solo", minutes: number, n: number, seed: number, buyer = (_: number) => true) {
  const s = room(mode, minutes, n, seed);
  const next = new Map<string, number>();
  const skill = (p: F.Fisher) => 0.5 + (0.45 * (Number(p.id) - 1000)) / Math.max(1, n - 1);
  while (s.phase === "running") {
    F.advance(s, 0.5);
    for (const p of Object.values(s.players)) {
      if (s.phase !== "running" || s.t < (next.get(p.id) ?? 0)) continue;
      const r = reply(s, p, rand(s) < skill(p));
      if (!r) continue; // đang gỡ dây
      next.set(p.id, s.t + r.wait + 9 + rand(s) * 6);
      if (!buyer(Number(p.id) - 1000) || s.end - s.t < 60) continue;
      const want: F.FishItem = p.rod < 2 ? "rod" : p.bucket < 1 ? "bucket" : "glow";
      try {
        if (mode === "team" && rand(s) < 0.05) F.buy(s, p, "tangle", s.teams.find((x) => x.id !== p.team)?.id);
        else F.buy(s, p, want);
      } catch (e) { if (!(e instanceof RuleError)) throw e; }
    }
  }
  return s;
}

describe("thả cần", () => {
  it("mỗi cần có tỉ lệ cộng đủ 100, cần tốt hơn thì cá đáng tiền hơn", () => {
    const worth = RODS.map((r) => {
      expect(Object.values(r.odds).reduce((a, b) => a + b)).toBe(100);
      return Object.entries(r.odds).reduce((sum, [k, w]) => { const f = Object.values(FISH).filter((x) => x.rarity === k); return sum + (w / 100) * (f.reduce((a, x) => a + x.price, 0) / f.length); }, 0);
    });
    expect(worth[1]).toBeGreaterThan(worth[0] + 3);
    expect(worth[2]).toBeGreaterThan(worth[1] + 3);
  });
  it("đúng thì câu được một con và nhận đúng giá; sai thì không mất xu, phải chờ và thấy đáp án", () => {
    const s = room("solo", 10, 4), p = s.players["1000"];
    const r = reply(s, p, true)!;
    expect(r.gain).toBe(FISH[r.fish!].price);
    expect(r.first).toBe(true);
    expect(p.coins).toBe(r.gain);
    const bad = reply(s, p, false)!;
    expect(bad).toMatchObject({ ok: false, gain: 0, wait: 5, explain: "vì" });
    expect(bad.fish).toBeUndefined();
    expect(p.coins).toBe(r.gain);
  });
  it("mồi chỉ hao khi thả cần, hết thì tự tháo; mồi giun không bao giờ ra giày", () => {
    const s = room("solo", 10, 1), p = s.players["1000"];
    for (let k = 0; k < 20; k++) {
      p.coins = 100; p.lockUntil = 0;
      F.buy(s, p, "worm");
      expect(() => F.buy(s, p, "glow")).toThrow("dùng hết đã");
      p.lockUntil = 0; reply(s, p, false); p.lockUntil = 0;
      expect(p.bait!.left).toBe(BAIT_CASTS);
      for (let i = 0; i < BAIT_CASTS; i++) expect(reply(s, p, true)!.fish).not.toBe("giay");
      expect(p.bait).toBeNull();
    }
  });
  it("lên cần, lên xô tới hết cấp thì thôi; xô cá làm cá bán được giá hơn", () => {
    const s = room("solo", 10, 1), p = s.players["1000"];
    p.coins = 1000;
    F.buy(s, p, "rod"); F.buy(s, p, "rod");
    expect(() => F.buy(s, p, "rod")).toThrow("cao nhất");
    for (let i = 0; i < BUCKET.max; i++) F.buy(s, p, "bucket");
    expect(() => F.buy(s, p, "bucket")).toThrow("cao nhất");
    const r = reply(s, p, true)!;
    expect(r.gain).toBe(Math.round(FISH[r.fish!].price * (1 + BUCKET.bonus * BUCKET.max)));
  });
  it("mua hỏng thì không mất xu", () => {
    const s = room("solo", 10, 2), p = s.players["1000"];
    p.coins = 45;
    for (const id of ["rod", "tangle", "constructor", "undefined"]) expect(() => F.buy(s, p, id as F.FishItem, 1)).toThrow(RuleError);
    expect(p.coins).toBe(45);
  });
});

describe("làm rối dây", () => {
  it("trúng đúng số bạn, chỉ khóa trả lời vài giây, rồi được miễn đòn; đội phải chờ hồi", () => {
    const s = room("team", 10, 40), p = s.players["1000"];
    const [foe, other] = s.teams.filter((x) => x.id !== p.team);
    p.coins = 500;
    F.buy(s, p, "tangle", foe.id);
    const hit = F.members(s, foe.id).filter((x) => x.tangledUntil > s.t);
    expect(hit).toHaveLength(TANGLE.hits);
    expect(p.coins).toBe(480);
    expect(() => F.buy(s, p, "tangle", other.id)).toThrow("đang hồi");
    expect(() => F.buy(s, p, "tangle", p.team)).toThrow();
    expect(reply(s, hit[0], true)).toBeNull();
    expect(hit[0].q).not.toBeNull(); // vẫn giữ câu đang đọc
    F.advance(s, TANGLE.secs);
    expect(reply(s, hit[0], true)!.ok).toBe(true);
    expect(hit[0].immuneUntil).toBeGreaterThan(s.t);
  });
  it("chơi cá nhân thì không có", () => {
    const s = room("solo", 10, 4), p = s.players["1000"];
    p.coins = 100;
    expect(() => F.buy(s, p, "tangle", 1)).toThrow(RuleError);
  });
});

describe("trận câu cá", () => {
  it("giàu nhất thì thắng, bằng xu thì cùng hạng; điểm đội là trung bình", () => {
    const s = room("team", 10, 8);
    F.members(s, s.teams[2].id).forEach((p, i) => { p.coins = i ? 30 : 10; });
    expect(F.teamRanks(s)[0]).toMatchObject({ team: s.teams[2], score: 20, rank: 1 });
    expect(F.playerRanks(s).slice(1).map((r) => r.rank)).toEqual([2, 3, 3, 3, 3, 3, 3]);
    F.finish(s);
    expect(s.events.at(-1)!.text).toContain(s.teams[2].name);
  });
  it("vào trễ thì có bằng bạn ít xu nhất", () => {
    const s = room("solo", 10, 3);
    Object.values(s.players).forEach((p, i) => { p.coins = 50 + i; });
    expect(F.join(s, "9999", "Trễ").coins).toBe(50);
  });
  it("tạm dừng thì đồng hồ đứng yên và không trả lời được", () => {
    const s = room("solo", 10, 1), p = s.players["1000"];
    nextQuestion(s, p, QS);
    s.paused = true;
    F.advance(s, 60);
    expect(s.t).toBe(0);
    expect(F.answer(s, p, p.q!.n, 0, QS)).toBeNull();
  });
  it("gói gửi màn hình chiếu và bạn khác không lộ mã 4 số", () => {
    for (const mode of ["team", "solo"] as const) {
      const s = room(mode, 10, 12);
      const v = fishViews(s, { t: "tick", game: "fish", phase: "running", paused: false, mode, left: 1, ev: [] }, "123456");
      const all = JSON.stringify([v.screen(), v.student(s.players["1003"])]);
      for (const id of Object.keys(s.players)) expect(all).not.toContain(id);
    }
  });
  it("lớp giả lập 50 em chạy hết trận ở mọi thời lượng và cả hai chế độ", () => {
    for (const mode of ["team", "solo"] as const) for (const m of MINUTES) {
      const s = simulate(mode, m, 50, 7);
      expect(s.phase).toBe("ended");
      for (const p of Object.values(s.players)) expect(p.coins).toBeGreaterThanOrEqual(0);
    }
  });
  it("em trả lời đúng nhiều hơn thường giàu hơn, và mua đồ có lợi hơn để dành", () => {
    for (const m of [5, 10, 20]) {
      let corr = 0, buy = 0, save = 0;
      for (let seed = 1; seed <= 12; seed++) {
        const all = Object.values(simulate("solo", m, 50, seed).players);
        const mean = (f: (p: F.Fisher) => number) => all.reduce((a, p) => a + f(p), 0) / all.length;
        const a = mean((p) => p.ok), b = mean((p) => p.coins);
        corr += mean((p) => (p.ok - a) * (p.coins - b)) / Math.sqrt(mean((p) => (p.ok - a) ** 2) * mean((p) => (p.coins - b) ** 2)) / 12;
        const half = Object.values(simulate("solo", m, 50, seed, (i) => i % 2 === 0).players);
        for (const p of half) if (Number(p.id) % 2) save += p.coins; else buy += p.coins;
      }
      expect(corr).toBeGreaterThan(0.6);
      expect(buy, `trận ${m} phút`).toBeGreaterThan(save);
    }
  });
});
