import { describe, expect, it } from "vitest";
import { MINUTES, TRACK_KM } from "../src/config";
import * as E from "../src/engine";

const QS: E.Question[] = Array.from({ length: 12 }, (_, i) => ({ text: `Câu ${i}`, options: ["a", "b", "c", "d"], correct: i % 4, explain: "vì" }));

function room(mode: E.Mode, minutes: number, players: number, seed = 1) {
  const s = E.newGame(mode, minutes, seed);
  for (let i = 0; i < players; i++) E.join(s, String(1000 + i), `HS ${i}`);
  E.start(s);
  return s;
}
const right = (p: E.Player) => p.q!.perm.indexOf(QS[p.q!.qi].correct);
function reply(s: E.State, p: E.Player, ok: boolean) {
  E.nextQuestion(s, p, QS);
  const r = right(p);
  return E.answer(s, p, p.q!.n, ok ? r : (r + 1) % 4, QS);
}

/** Lớp giả lập: mỗi em nghĩ ~10 giây, đúng `acc`, mua đồ theo thói quen riêng. */
export function simulate(mode: E.Mode, minutes: number, n: number, acc: number, seed: number) {
  const s = room(mode, minutes, n, seed);
  const next = new Map<string, number>();
  while (s.phase === "running") {
    E.advance(s, 0.5);
    for (const p of Object.values(s.players)) {
      if (s.phase !== "running") break;
      if (s.t < (next.get(p.id) ?? 0)) continue;
      const res = reply(s, p, E.rand(s) < acc)!;
      next.set(p.id, s.t + res.wait + 7 + E.rand(s) * 6);
      const me = E.teamOf(s, p);
      const foes = s.teams.filter((x) => x !== me);
      const r = E.rand(s);
      try {
        if (r < 0.5) E.buy(s, p, me.treads < 2 && E.rand(s) < 0.15 ? "treads" : "engine");
        else if (p.coins >= 50) E.buy(s, p, (["rocket", "mud", "mine", "shield", "repair"] as const)[Math.floor(E.rand(s) * 5)], foes[Math.floor(E.rand(s) * foes.length)]?.id);
      } catch (e) { if (!(e instanceof E.RuleError)) throw e; }
      if (s.fork && !s.fork.resolved) E.vote(s, p, E.rand(s) < 0.5 ? 0 : 1);
    }
  }
  return s;
}

describe("câu hỏi và xu", () => {
  it("đúng thì được 10 xu, sai thì không mất xu nhưng phải chờ và thấy đáp án kèm giải thích", () => {
    const s = room("team", 10, 4);
    const p = s.players["1000"];
    expect(reply(s, p, true)).toMatchObject({ ok: true, gain: 10, wait: 0 });
    const bad = reply(s, p, false)!;
    expect(bad).toMatchObject({ ok: false, wait: 5, explain: "vì" });
    expect(p.coins).toBe(10);
    E.nextQuestion(s, p, QS);
    expect(p.q).toBeNull(); // đang chờ
    E.advance(s, 5);
    E.nextQuestion(s, p, QS);
    expect(p.q).not.toBeNull();
  });
  it("sai liên tiếp thì chờ lâu dần, để bấm bừa không có lợi", () => {
    const s = room("team", 10, 4);
    const p = s.players["1000"];
    expect([0, 1, 2, 3].map(() => { const r = reply(s, p, false)!; E.advance(s, r.wait); return r.wait; })).toEqual([5, 8, 12, 12]);
  });
  it("không nhận một câu trả lời hai lần", () => {
    const s = room("team", 10, 4);
    const p = s.players["1000"];
    E.nextQuestion(s, p, QS);
    const n = p.q!.n;
    E.answer(s, p, n, right(p), QS);
    expect(E.answer(s, p, n, 0, QS)).toBeNull();
    expect(p.coins).toBe(10);
  });
  it("đi hết bộ rồi mới lặp lại", () => {
    const s = room("team", 10, 4);
    const p = s.players["1000"];
    for (let i = 0; i < QS.length; i++) reply(s, p, true);
    expect(new Set(p.log.map((l) => l[0])).size).toBe(QS.length);
  });
  it("giữ nguyên thứ tự khi có đáp án kiểu “Cả A và B”", () => {
    const s = room("team", 10, 1);
    const p = s.players["1000"];
    const qs = [{ text: "?", options: ["x", "y", "z", "Cả A và B đều đúng"], correct: 3, explain: "" }];
    for (let i = 0; i < 10; i++) { E.nextQuestion(s, p, qs); expect(p.q!.perm).toEqual([0, 1, 2, 3]); E.answer(s, p, p.q!.n, 3, qs); }
  });
});

describe("xe và vật phẩm", () => {
  it("không nâng cấp thì 1 phút đi 100 km và không về đích", () => {
    const s = room("team", 10, 4);
    s.forkTimes = [];
    E.advance(s, 60);
    expect(s.teams[0].dist).toBeCloseTo(100, 3);
    s.stormStart = 1e9;
    E.advance(s, 1000);
    expect(s.phase).toBe("ended");
    expect(s.teams[0].dist).toBeCloseTo(1000, 0);
  });
  it("cả đội góp xu lên động cơ", () => {
    const s = room("team", 10, 8);
    const [a, b] = Object.values(s.players).filter((p) => p.team === s.teams[0].id);
    a.coins = 50; b.coins = 50;
    E.buy(s, a, "engine");
    expect(s.teams[0].engine).toBe(0);
    E.buy(s, b, "engine");
    expect(s.teams[0].engine).toBe(1);
    expect(b.coins).toBe(20); // chỉ lấy phần còn thiếu
    expect(E.speedOf(s, s.teams[0])).toBe(120);
  });
  it("bắn bùn: chậm một nửa, sau đó được miễn đòn; khiên chặn một đòn", () => {
    const s = room("team", 10, 4);
    const p = s.players["1000"];
    const me = E.teamOf(s, p);
    const [f1, f2] = s.teams.filter((x) => x !== me);
    p.coins = 500;
    E.buy(s, p, "mud", f1.id);
    expect(E.speedOf(s, f1)).toBe(50);
    expect(() => E.buy(s, p, "mud", f2.id)).toThrow("đang hồi");
    me.ready = {};
    expect(() => E.buy(s, p, "mud", f1.id)).toThrow("miễn đòn");
    f2.shield = true;
    E.buy(s, p, "mud", f2.id);
    expect(f2.shield).toBe(false);
    expect(f2.slow).toBeNull();
    expect(p.coins).toBe(400);
  });
  it("mìn chỉ trúng xe phía sau chạy qua, không trúng xe thả", () => {
    const s = room("team", 10, 2);
    s.forkTimes = [];
    const [a, b] = s.teams;
    a.dist = 10;
    const p = Object.values(s.players).find((p) => p.team === a.id)!;
    p.coins = 50;
    E.buy(s, p, "mine");
    E.advance(s, 7);
    expect(a.slow).toBeNull();
    expect(b.slow?.kind).toBe("mine");
    expect(s.mines).toHaveLength(0);
  });
  it("mua hỏng thì không mất xu", () => {
    const s = room("team", 10, 2);
    const p = s.players["1000"];
    p.coins = 100;
    expect(() => E.buy(s, p, "repair")).toThrow();
    expect(() => E.buy(s, p, "mud", 999)).toThrow();
    expect(() => E.buy(s, p, "constructor" as never)).toThrow();
    expect(p.coins).toBe(100);
  });
  it("đi khác ngả thì không bắn nhau được", () => {
    const s = room("team", 10, 2);
    const p = s.players["1000"];
    p.coins = 100;
    const me = E.teamOf(s, p);
    const foe = s.teams.find((x) => x !== me)!;
    me.route = "city"; foe.route = "canyon";
    expect(() => E.buy(s, p, "mud", foe.id)).toThrow("ngả khác");
  });
});

describe("trận đấu", () => {
  it("chia đội đều nhau", () => {
    const s = room("team", 10, 50);
    const n = s.teams.map((x) => Object.values(s.players).filter((p) => p.team === x.id).length);
    expect(Math.max(...n) - Math.min(...n)).toBeLessThanOrEqual(1);
  });
  it("tạm dừng thì đứng yên", () => {
    const s = room("team", 10, 4);
    s.paused = true;
    E.advance(s, 60);
    expect(s.t).toBe(0);
  });
  it("trả lời đúng liên tiếp trong bão thì bật lá chắn", () => {
    const s = room("team", 10, 1);
    s.storm = 9999;
    const p = s.players["1000"];
    for (let i = 0; i < 3; i++) reply(s, p, true);
    expect(s.teams[0].stormShieldUntil).toBeGreaterThan(s.t);
  });
  it("lớp giả lập 50 em chạy hết trận ở mọi thời lượng và cả hai chế độ", () => {
    for (const mode of ["team", "solo"] as const)
      for (const m of MINUTES) {
        const s = simulate(mode, m, 50, 0.75, 7);
        const top = E.ranking(s)[0];
        expect(s.phase).toBe("ended");
        expect(s.forkTimes).toHaveLength(0);
        expect(top.dist / TRACK_KM[m]).toBeGreaterThan(0.8);
        expect(s.t / s.end).toBeGreaterThan(0.8);
        for (const p of Object.values(s.players)) expect(p.coins).toBeGreaterThanOrEqual(0);
      }
  });
});
