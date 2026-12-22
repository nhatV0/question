// Luật trò Câu cá. Thuần tính toán như engine.ts; phần hỏi đáp dùng chung với trò 1.
import { BAIT_CASTS, BAITS, BUCKET, FISH, LUCKY, RODS, SHORT_SALE, SOLO_COLORS, TANGLE, TEAMS, type BaitId, type FishId, type Odds, type Rarity } from "./config";
import { grade, newPlayer, rand, rankBy, RuleError, uniqueName, type AnswerResult, type Core, type Mode, type Player, type Question } from "./engine";

export type Fisher = Player & {
  color: string; rod: number; bucket: number;
  bait: { id: BaitId; left: number } | null;
  tangledUntil: number; immuneUntil: number;
  caught: Partial<Record<FishId, number>>;
};
export type FishTeam = { id: number; name: string; color: string; ready: number };
export type FishState = Core & {
  game: "fish"; players: Record<string, Fisher>; teams: FishTeam[];
  /** Cá vừa câu được từ lần gửi trước, để màn hình chiếu cho cá nhảy. */
  splash: FishId[];
};
export type FishItem = "rod" | "bucket" | BaitId | "tangle";
export type CatchResult = AnswerResult & { fish?: FishId; first?: boolean };

export function newGame(mode: Mode, minutes: number, seed: number): FishState {
  const s: FishState = {
    game: "fish", phase: "lobby", paused: false, mode, minutes, t: 0, end: minutes * 60,
    players: {}, teams: [], splash: [], rng: seed >>> 0, nextId: 1, events: [],
  };
  if (mode === "team") s.teams = TEAMS.map((x) => ({ id: s.nextId++, name: x.name, color: x.color, ready: 0 }));
  return s;
}

const list = (s: FishState) => Object.values(s.players);
export const members = (s: FishState, team: number) => list(s).filter((p) => p.team === team);

export function join(s: FishState, id: string, name: string): Fisher {
  if (s.phase === "ended") throw new RuleError("Trận đã kết thúc.");
  const all = list(s);
  const team = [...s.teams].sort((a, b) => members(s, a.id).length - members(s, b.id).length)[0];
  const peers = team ? members(s, team.id) : all;
  const p: Fisher = {
    ...newPlayer(id, uniqueName(all, name), team?.id ?? 0),
    color: team?.color ?? SOLO_COLORS[(s.nextId++ - 1) % SOLO_COLORS.length],
    rod: 0, bucket: 0, bait: null, tangledUntil: 0, immuneUntil: 0, caught: {},
  };
  // Vào trễ thì có bằng bạn ít xu nhất, để không kéo cả đội xuống.
  p.coins = peers.length ? Math.min(...peers.map((x) => x.coins)) : 0;
  return (s.players[id] = p);
}
export function leave(s: FishState, id: string) { delete s.players[id]; }

export function start(s: FishState) {
  if (s.phase !== "lobby") throw new RuleError("Trận đã bắt đầu rồi.");
  if (!list(s).length) throw new RuleError("Chưa có học sinh nào trong phòng.");
  s.teams = s.teams.filter((x) => members(s, x.id).length > 0);
  s.phase = "running";
  s.events.push({ k: "start", text: "Thả câu thôi!" });
}
export function finish(s: FishState) {
  if (s.phase !== "running") return;
  s.phase = "ended";
  s.paused = false;
  const w = s.mode === "team" ? teamRanks(s)[0]?.team : playerRanks(s)[0]?.p;
  s.events.push({ k: "end", text: w ? `${w.name} giàu nhất hồ!` : "Hết giờ!" });
}
export function advance(s: FishState, dt: number) {
  if (s.phase !== "running" || s.paused) return;
  s.t += dt;
  if (s.t >= s.end) finish(s);
}

/** Giàu nhất thì thắng: xếp theo xu đang có, không phải xu đã kiếm. */
export const playerRanks = (s: FishState) => rankBy(list(s), (p) => p.coins);
/** Điểm đội là số xu trung bình mỗi bạn, để đội đông hơn một em không có lợi. */
export function teamRanks(s: FishState): { team: FishTeam; score: number; rank: number }[] {
  const rows = s.teams.map((team) => {
    const m = members(s, team.id);
    return { team, score: m.length ? Math.round(m.reduce((n, p) => n + p.coins, 0) / m.length) : 0, rank: 0 };
  }).sort((a, b) => b.score - a.score);
  rows.forEach((r, i) => { r.rank = i && r.score === rows[i - 1].score ? rows[i - 1].rank : i + 1; });
  return rows;
}

/** Em đang ở phần tư cuối bảng thì có đàn cá bơi gần thuyền. */
export function isLucky(s: FishState, p: Fisher): boolean {
  const all = list(s);
  if (s.t < LUCKY.after || all.length < LUCKY.minPlayers) return false;
  const richer = all.filter((x) => x.coins > p.coins).length;
  return richer >= all.length * (1 - LUCKY.share);
}
export function oddsOf(s: FishState, p: Fisher): Odds {
  const o = { ...RODS[p.rod].odds };
  const bait = p.bait && BAITS[p.bait.id];
  if (bait) { o.common -= bait.pts; o[bait.to] += bait.pts; }
  if (bait?.noJunk || isLucky(s, p)) { o.common += o.junk; o.junk = 0; }
  return o;
}
function draw(s: FishState, p: Fisher): FishId {
  const odds = oddsOf(s, p);
  let r = rand(s) * 100, rarity: Rarity = "common";
  for (const [k, w] of Object.entries(odds) as [Rarity, number][]) {
    if (r < w) { rarity = k; break; }
    r -= w;
  }
  const pool = (Object.keys(FISH) as FishId[]).filter((f) => FISH[f].rarity === rarity);
  return pool[Math.floor(rand(s) * pool.length)];
}

/** Trả lời đúng thì được thả cần một lần; cá bán ngay lấy xu. */
export function answer(s: FishState, p: Fisher, n: number, choice: number, qs: Question[]): CatchResult | null {
  if (s.t < p.tangledUntil - 0.4) return null; // đang gỡ dây; dung sai cho độ trễ mạng
  const r = grade(s, p, n, choice, qs);
  if (!r?.ok) return r;
  const fish = draw(s, p);
  if (p.bait && --p.bait.left <= 0) p.bait = null;
  const gain = Math.round(FISH[fish].price * (1 + BUCKET.bonus * p.bucket));
  const first = !p.caught[fish];
  p.caught[fish] = (p.caught[fish] ?? 0) + 1;
  p.coins += gain; p.earned += gain;
  s.splash.push(fish);
  if (FISH[fish].rarity === "legend") s.events.push({ k: "legend", fish, text: `${p.name} câu được ${FISH[fish].name}!` });
  return { ...r, gain, fish, first };
}

/** Giá món tiếp theo, null nếu đã lên hết cấp. */
export function priceOf(s: FishState, p: Fisher, id: FishItem): number | null {
  const sale = (v: number) => Math.round(v * (SHORT_SALE[s.minutes] ?? 1));
  if (id === "rod") return p.rod + 1 < RODS.length ? sale(RODS[p.rod + 1].price) : null;
  if (id === "bucket") return p.bucket < BUCKET.max ? sale(BUCKET.price + BUCKET.step * p.bucket) : null;
  return id === "tangle" ? TANGLE.price : BAITS[id].price;
}

export function buy(s: FishState, p: Fisher, id: FishItem, target?: number): string {
  if (s.phase !== "running" || s.paused) throw new RuleError("Trận đang tạm dừng.");
  if (id !== "rod" && id !== "bucket" && id !== "tangle" && !Object.hasOwn(BAITS, id)) throw new RuleError("Không có món này.");
  const price = priceOf(s, p, id);
  if (price === null) throw new RuleError("Đã lên cấp cao nhất.");
  if (p.coins < price) throw new RuleError("Chưa đủ xu.");
  let msg: string;
  if (id === "rod") msg = `Em có ${RODS[++p.rod].name.toLowerCase()} rồi!`;
  else if (id === "bucket") msg = `Xô cá lên cấp ${++p.bucket}!`;
  else if (id === "tangle") msg = tangle(s, p, target);
  else {
    if (p.bait) throw new RuleError(`${BAITS[p.bait.id].name} còn ${p.bait.left} lần, em dùng hết đã.`);
    p.bait = { id, left: BAIT_CASTS };
    msg = `Đã móc ${BAITS[id].name.toLowerCase()}!`;
  }
  p.coins -= price;
  return msg;
}

function tangle(s: FishState, p: Fisher, target?: number): string {
  const me = s.teams.find((x) => x.id === p.team);
  if (!me) throw new RuleError("Chơi cá nhân thì không làm rối dây nhau.");
  if (s.t < me.ready) throw new RuleError("Món này đang hồi.");
  const foe = s.teams.find((x) => x.id === target && x !== me);
  if (!foe) throw new RuleError("Chọn một đội khác.");
  const pool = members(s, foe.id).filter((x) => s.t >= x.immuneUntil);
  if (!pool.length) throw new RuleError("Đội đó vừa gỡ dây xong, đang được miễn đòn.");
  for (let i = 0; i < TANGLE.hits && pool.length; i++) {
    const [x] = pool.splice(Math.floor(rand(s) * pool.length), 1);
    x.tangledUntil = s.t + TANGLE.secs;
    x.immuneUntil = x.tangledUntil + TANGLE.immune;
  }
  me.ready = s.t + TANGLE.cooldown;
  s.events.push({ k: "tangle", team: me.id, to: foe.id, text: `${me.name} làm rối dây câu của ${foe.name}` });
  return `Đã làm rối dây của ${foe.name}!`;
}
