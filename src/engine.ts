// Luật trò Đường đua tử thần. Thuần tính toán: không mạng, không đồng hồ, không DOM.
import {
  BASE_SPEED, COINS_PER_CORRECT, ENGINE_SPEED, FORK, IMMUNE_SECS, ITEMS, LAST_PLACE_BONUS, MINE, MUD,
  ROCKET, ROUTES, SOLO_COLORS, STORM, TEAMS, TRACK_KM, TREADS_CUT, WRONG_WAIT,
  type FishId, type Game, type ItemId, type Outcome, type RouteId,
} from "./config";

export type Question = { text: string; options: string[]; correct: number; explain: string };
export type Mode = "team" | "solo";

export type Team = {
  id: number; name: string; color: string;
  dist: number; speed: number;
  engine: number; treads: number;
  fund: { engine: number; treads: number };
  slow: { kind: "mud" | "mine"; until: number } | null;
  boostUntil: number; shield: boolean; immuneUntil: number;
  ready: Partial<Record<ItemId, number>>;
  route: RouteId | null; outcome: Outcome | null;
  streak: number; stormShieldUntil: number; drag: number;
};
/** Phần của mỗi em mà trò nào cũng có: xu, số câu đúng sai, chồng câu hỏi. */
export type Player = {
  id: string; name: string; team: number;
  coins: number; earned: number; ok: number; bad: number; wrongRun: number; lockUntil: number;
  deck: number[];
  q: { n: number; qi: number; perm: number[] } | null;
  qn: number;
  log: [qi: number, ok: 0 | 1][];
};
export type Mine = { id: number; team: number; pos: number };
export type Fork = { opts: [RouteId, RouteId]; voteEnd: number; branchEnd: number; votes: Record<string, 0 | 1>; resolved: boolean };
export type GameEvent = { k: string; team?: number; to?: number; text: string; fish?: FishId };

/** Phần của trận mà trò nào cũng có. Phòng tạo từ trước khi có trò 2 thì không ghi `game`, coi như trò 1. */
export type Core = {
  game?: Game; phase: "lobby" | "running" | "ended"; paused: boolean;
  mode: Mode; minutes: number; t: number; end: number;
  rng: number; nextId: number; events: GameEvent[];
};
export type State = Core & {
  game?: "race"; track: number;
  teams: Team[]; players: Record<string, Player>;
  mines: Mine[]; fork: Fork | null; forkTimes: number[];
  stormStart: number; storm: number | null;
};

export class RuleError extends Error {}

export function newGame(mode: Mode, minutes: number, seed: number): State {
  const end = minutes * 60;
  const stormStart = end - Math.min(STORM.maxSecs, end * STORM.share);
  const forks = minutes <= 5 ? 1 : Math.min(7, Math.round(minutes / 6));
  const first = end * 0.15;
  const last = stormStart - FORK.vote - FORK.branch - 5;
  const s: State = {
    game: "race", phase: "lobby", paused: false, mode, minutes, t: 0, end, track: TRACK_KM[minutes],
    teams: [], players: {}, mines: [], fork: null,
    forkTimes: Array.from({ length: forks }, (_, i) => (forks === 1 ? (first + last) / 2 : first + ((last - first) * i) / (forks - 1))),
    stormStart, storm: null, rng: seed >>> 0, nextId: 1, events: [],
  };
  if (mode === "team") TEAMS.forEach((x) => addTeam(s, x.name, x.color));
  return s;
}

function addTeam(s: State, name: string, color: string): Team {
  const team: Team = {
    id: s.nextId++, name, color, dist: 0, speed: BASE_SPEED, engine: 0, treads: 0, fund: { engine: 0, treads: 0 },
    slow: null, boostUntil: 0, shield: false, immuneUntil: 0, ready: {}, route: null, outcome: null,
    streak: 0, stormShieldUntil: 0, drag: 1,
  };
  s.teams.push(team);
  return team;
}

/** mulberry32, trạng thái nằm trong State để chạy lại được y hệt. */
export function rand(s: Core): number {
  s.rng = (s.rng + 0x6d2b79f5) >>> 0;
  let x = s.rng;
  x = Math.imul(x ^ (x >>> 15), x | 1);
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
}
function shuffle(s: Core, n: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand(s) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const size = (s: State, team: number) => Object.values(s.players).reduce((n, p) => n + (p.team === team ? 1 : 0), 0);
export const teamOf = (s: State, p: Player) => s.teams.find((x) => x.id === p.team)!;
export const ranking = (s: State) => [...s.teams].sort((a, b) => b.dist - a.dist);
const isLast = (s: State, team: Team) => s.teams.length > 1 && s.t > 60 && ranking(s).at(-1) === team;

export function uniqueName(players: Player[], name: string): string {
  const taken = new Set(players.map((p) => p.name));
  let unique = name;
  for (let i = 2; taken.has(unique); i++) unique = `${name} (${i})`;
  return unique;
}
export const newPlayer = (id: string, name: string, team: number): Player => ({
  id, name, team, coins: 0, earned: 0, ok: 0, bad: 0, wrongRun: 0, lockUntil: 0, deck: [], q: null, qn: 0, log: [],
});

export function join(s: State, id: string, name: string): Player {
  if (s.phase === "ended") throw new RuleError("Trận đã kết thúc.");
  const unique = uniqueName(Object.values(s.players), name);
  let team: Team;
  if (s.mode === "solo") {
    const from = s.teams.length ? Math.min(...s.teams.map((x) => x.dist)) : 0;
    team = addTeam(s, unique, SOLO_COLORS[s.teams.length % SOLO_COLORS.length]);
    team.dist = from; // vào trễ thì đứng ngang xe cuối
  } else {
    team = [...s.teams].sort((a, b) => size(s, a.id) - size(s, b.id))[0];
  }
  return (s.players[id] = newPlayer(id, unique, team.id));
}

export function leave(s: State, id: string) {
  const p = s.players[id];
  if (!p) return;
  delete s.players[id];
  if (s.fork) delete s.fork.votes[id];
  if (s.mode === "solo") {
    s.teams = s.teams.filter((x) => x.id !== p.team);
    s.mines = s.mines.filter((m) => m.team !== p.team);
  }
}

export function start(s: State) {
  if (s.phase !== "lobby") throw new RuleError("Trận đã bắt đầu rồi.");
  if (!Object.keys(s.players).length) throw new RuleError("Chưa có học sinh nào trong phòng.");
  s.teams = s.teams.filter((x) => size(s, x.id) > 0);
  s.phase = "running";
  s.events.push({ k: "start", text: "Xuất phát!" });
}

export function finish(s: State) {
  if (s.phase !== "running") return;
  s.phase = "ended";
  s.paused = false;
  s.fork = null;
  const w = ranking(s)[0];
  s.events.push({ k: "end", team: w.id, text: `${w.name} chiến thắng!` });
}

export function speedOf(s: State, x: Team): number {
  let v = BASE_SPEED + ENGINE_SPEED * x.engine + (s.t < x.boostUntil ? ROCKET.speed : 0);
  if (x.slow) v *= x.slow.kind === "mud" ? MUD.mult : MINE.mult;
  if (x.outcome === "fast") v *= FORK.fastMult;
  if (x.outcome === "sand") v *= FORK.sandMult;
  return v * x.drag;
}

/** Cho thời gian trôi dt giây. Chia nhỏ để kết quả không phụ thuộc nhịp gọi. */
export function advance(s: State, dt: number) {
  while (dt > 1e-6 && s.phase === "running" && !s.paused) {
    const d = Math.min(dt, 0.25);
    dt -= d;
    tick(s, d);
  }
}

function tick(s: State, d: number) {
  s.t += d;
  tickFork(s);
  for (const x of s.teams) {
    if (x.slow && s.t >= x.slow.until) x.slow = null;
    x.speed = speedOf(s, x);
    const before = x.dist;
    x.dist += (x.speed * d) / 60;
    if (!x.route) hitMines(s, x, before);
  }
  tickStorm(s, d);
  if (s.t >= s.end || s.teams.some((x) => x.dist >= s.track)) finish(s);
}

function hitMines(s: State, x: Team, before: number) {
  if (s.t < x.immuneUntil || x.slow) return;
  const m = s.mines.find((m) => m.team !== x.id && m.pos > before && m.pos <= x.dist);
  if (!m) return;
  s.mines = s.mines.filter((o) => o !== m);
  const owner = s.teams.find((o) => o.id === m.team);
  hurt(s, x, "mine", owner);
}

/** Trả về false nếu khiên đã chặn. */
function hurt(s: State, x: Team, kind: "mud" | "mine", by?: Team): boolean {
  const what = kind === "mud" ? "bùn" : "mìn";
  if (x.shield) {
    x.shield = false;
    x.immuneUntil = s.t + IMMUNE_SECS;
    s.events.push({ k: "block", team: by?.id, to: x.id, text: `${x.name} dùng khiên chặn ${what}` });
    return false;
  }
  const secs = (kind === "mud" ? MUD.secs : MINE.secs) * (1 - TREADS_CUT * x.treads) * (by && isLast(s, by) ? LAST_PLACE_BONUS : 1);
  x.slow = { kind, until: s.t + secs };
  x.immuneUntil = x.slow.until + IMMUNE_SECS;
  s.events.push({ k: kind === "mud" ? "mud" : "boom", team: by?.id, to: x.id, text: kind === "mud" ? `${by?.name} bắn bùn trúng ${x.name}` : `${x.name} cán phải mìn` });
  return true;
}

function tickFork(s: State) {
  const f = s.fork;
  if (!f) {
    if (s.forkTimes.length && s.t >= s.forkTimes[0]) {
      s.forkTimes.shift();
      const ids = Object.keys(ROUTES) as RouteId[];
      const [a, b] = shuffle(s, ids.length);
      s.fork = { opts: [ids[a], ids[b]], voteEnd: s.t + FORK.vote, branchEnd: s.t + FORK.vote + FORK.branch, votes: {}, resolved: false };
      s.events.push({ k: "fork", text: "Ngã rẽ bí ẩn phía trước!" });
    }
    return;
  }
  if (!f.resolved && s.t >= f.voteEnd) {
    f.resolved = true;
    for (const x of s.teams) {
      const votes = [0, 0];
      for (const [pid, v] of Object.entries(f.votes)) if (s.players[pid]?.team === x.id) votes[v]++;
      const pick = votes[0] === votes[1] ? (rand(s) < 0.5 ? 0 : 1) : votes[0] > votes[1] ? 0 : 1;
      x.route = f.opts[pick];
      let r = rand(s);
      for (const [o, w] of Object.entries(ROUTES[x.route].odds) as [Outcome, number][]) {
        if (w > 0 && r <= w) { x.outcome = o; break; }
        r -= w;
      }
      x.outcome ??= "calm";
      if (x.outcome === "supply") {
        for (const p of Object.values(s.players)) if (p.team === x.id) p.coins += FORK.supplyCoins;
      }
      const luck = { fast: "gặp đường tắt, chạy nhanh hơn", sand: "dính bão cát, chạy chậm lại", supply: `nhặt được thùng tiếp tế, mỗi bạn ${FORK.supplyCoins} xu`, calm: "đi qua êm xuôi" }[x.outcome];
      s.events.push({ k: "route", team: x.id, text: `${x.name} ${luck}` });
    }
  } else if (f.resolved && s.t >= f.branchEnd) {
    for (const x of s.teams) x.route = x.outcome = null;
    s.fork = null;
    s.events.push({ k: "merge", text: "Các xe nhập lại đường chính" });
  }
}

function tickStorm(s: State, d: number) {
  if (s.t < s.stormStart) return;
  if (s.storm === null) {
    s.storm = Math.min(...s.teams.map((x) => x.dist)) - 40;
    s.events.push({ k: "storm", text: "Bão phóng xạ đang đuổi tới! Trả lời đúng liên tiếp để bật lá chắn" });
  }
  // Bão luôn vừa đủ nhanh để cuối trận áp sát xe dẫn đầu, nên trận nào cũng có cao trào.
  const lead = ranking(s)[0];
  const left = Math.max(1, s.end - s.t);
  const goal = lead.dist + ((BASE_SPEED + ENGINE_SPEED * lead.engine) * left) / 60;
  s.storm += Math.max(0, ((goal * 0.97 - s.storm) / left) * d);
  for (const x of s.teams) {
    const inside = x.dist < s.storm && s.t >= x.stormShieldUntil;
    x.drag = inside ? Math.max(STORM.minDrag, x.drag - 0.04 * d) : Math.min(1, x.drag + 0.1 * d);
  }
}

export const streakNeeded = (s: State, team: number) => Math.min(5, 2 + Math.ceil(size(s, team) / 3));

const KEEP_ORDER = /(tất cả|cả)\s.*(trên|đều|đúng|sai)|^cả\s|\b[A-F]\s*(và|,|hoặc)\s*[A-F]\b|không có (đáp án|phương án)/i;

export function nextQuestion(s: Core, p: Player, qs: Question[]) {
  if (s.phase !== "running" || s.paused) return;
  if (s.t < p.lockUntil - 0.4) return; // dung sai nhỏ cho độ trễ mạng
  if (p.q) return;
  if (!p.deck.length) p.deck = shuffle(s, qs.length);
  const qi = p.deck.pop()!;
  const opts = qs[qi].options;
  const fixed = opts.some((o) => KEEP_ORDER.test(o));
  p.q = { n: ++p.qn, qi, perm: fixed ? opts.map((_, i) => i) : shuffle(s, opts.length) };
}

export type AnswerResult = { ok: boolean; correct: number; explain: string; gain: number; wait: number };
/** Chấm một câu và ghi vào sổ của em. Phần thưởng do từng trò tự tính. */
export function grade(s: Core, p: Player, n: number, choice: number, qs: Question[]): AnswerResult | null {
  if (s.phase !== "running" || s.paused || !p.q || p.q.n !== n || !Object.hasOwn(p.q.perm, choice)) return null;
  const { qi, perm } = p.q;
  const q = qs[qi];
  const ok = perm[choice] === q.correct;
  p.q = null;
  p.log.push([qi, ok ? 1 : 0]);
  let wait = 0;
  if (ok) { p.ok++; p.wrongRun = 0; }
  else {
    p.bad++;
    wait = WRONG_WAIT[Math.min(p.wrongRun, WRONG_WAIT.length - 1)];
    p.wrongRun++;
    p.lockUntil = s.t + wait;
  }
  return { ok, correct: perm.indexOf(q.correct), explain: q.explain, gain: 0, wait };
}

export function answer(s: State, p: Player, n: number, choice: number, qs: Question[]): AnswerResult | null {
  const r = grade(s, p, n, choice, qs);
  if (!r) return null;
  const team = teamOf(s, p);
  if (!r.ok) { team.streak = 0; return r; }
  p.coins += COINS_PER_CORRECT; p.earned += COINS_PER_CORRECT;
  team.streak++;
  if (s.storm !== null && team.streak >= streakNeeded(s, team.id)) {
    team.streak = 0;
    team.stormShieldUntil = s.t + STORM.shieldSecs;
    team.drag = 1;
    s.events.push({ k: "stormshield", team: team.id, text: `${team.name} bật lá chắn chống bão` });
  }
  return { ...r, gain: COINS_PER_CORRECT };
}

/** Giá hiện tại. Đồ nâng cấp nhân theo số thành viên để đội đông và đội ít công bằng. */
export function priceOf(s: State, x: Team, id: ItemId): number {
  const it = ITEMS[id];
  if (id === "engine" || id === "treads") return (it.price + it.step! * x[id]) * Math.max(1, size(s, x.id));
  return it.price;
}

export function buy(s: State, p: Player, id: ItemId, target?: number): string {
  if (s.phase !== "running" || s.paused) throw new RuleError("Trận đang tạm dừng.");
  const it = ITEMS[id];
  if (!it) throw new RuleError("Không có món này.");
  const me = teamOf(s, p);
  if (id === "engine" || id === "treads") {
    if (it.max && me[id] >= it.max) throw new RuleError("Đã lên cấp cao nhất.");
    if (p.coins <= 0) throw new RuleError("Em chưa có xu để góp.");
    const give = Math.min(p.coins, priceOf(s, me, id) - me.fund[id]);
    p.coins -= give;
    me.fund[id] += give;
    if (me.fund[id] < priceOf(s, me, id)) return `Đã góp ${give} xu`;
    me.fund[id] = 0;
    me[id]++;
    s.events.push({ k: id, team: me.id, text: `${me.name} lên ${it.name} cấp ${me[id]}` });
    return `${it.name} lên cấp ${me[id]}!`;
  }
  if (p.coins < it.price) throw new RuleError("Chưa đủ xu.");
  if (s.t < (me.ready[id] ?? 0)) throw new RuleError("Món này đang hồi.");
  const bonus = isLast(s, me) ? LAST_PLACE_BONUS : 1;
  let msg = "";
  if (id === "rocket") {
    me.boostUntil = s.t + ROCKET.secs * bonus;
    s.events.push({ k: "rocket", team: me.id, text: `${me.name} bật tên lửa đẩy` });
    msg = "Tên lửa đã kích hoạt!";
  } else if (id === "mud") {
    const foe = s.teams.find((x) => x.id === target && x !== me);
    if (!foe) throw new RuleError("Chọn một xe để bắn.");
    if (foe.route !== me.route) throw new RuleError("Xe đó đang đi ngả khác, không bắn tới.");
    if (s.t < foe.immuneUntil || foe.slow) throw new RuleError("Xe đó vừa bị đánh, đang được miễn đòn.");
    msg = hurt(s, foe, "mud", me) ? `Trúng ${foe.name}!` : `${foe.name} có khiên, đòn bị chặn.`;
  } else if (id === "mine") {
    if (me.route) throw new RuleError("Trong ngã rẽ không thả mìn được.");
    if (!s.teams.some((x) => x !== me && x.dist < me.dist - 0.5)) throw new RuleError("Không có xe nào phía sau.");
    s.mines.push({ id: s.nextId++, team: me.id, pos: me.dist - 0.5 });
    s.events.push({ k: "mine", team: me.id, text: `${me.name} thả mìn` });
    msg = "Đã thả mìn sau xe!";
  } else if (id === "shield") {
    if (me.shield) throw new RuleError("Xe đang có khiên rồi.");
    me.shield = true;
    s.events.push({ k: "shield", team: me.id, text: `${me.name} bật khiên` });
    msg = "Đã bật khiên!";
  } else {
    if (!me.slow) throw new RuleError("Xe đang chạy tốt, chưa cần sửa.");
    me.slow = null;
    me.immuneUntil = s.t + IMMUNE_SECS;
    s.events.push({ k: "repair", team: me.id, text: `${me.name} đã sửa xong xe` });
    msg = "Đã sửa xong!";
  }
  p.coins -= it.price;
  me.ready[id] = s.t + it.cooldown;
  return msg;
}

export function vote(s: State, p: Player, choice: number) {
  if (s.fork && !s.fork.resolved && (choice === 0 || choice === 1)) s.fork.votes[p.id] = choice;
}

/** Thứ hạng từng em: chơi đội thì theo xu kiếm được, chơi cá nhân thì theo quãng đường. Bằng nhau thì cùng hạng. */
export function playerRanks(s: State): { p: Player; rank: number }[] {
  const dist = new Map(s.teams.map((x) => [x.id, x.dist]));
  return rankBy(Object.values(s.players), (p) => (s.mode === "solo" ? dist.get(p.team)! : p.earned));
}
export function rankBy<P extends Player>(players: P[], key: (p: P) => number): { p: P; rank: number }[] {
  const list = [...players].sort((a, b) => key(b) - key(a) || a.name.localeCompare(b.name, "vi"));
  let rank = 0;
  return list.map((p, i) => {
    if (i === 0 || key(p) !== key(list[i - 1])) rank = i + 1;
    return { p, rank };
  });
}
