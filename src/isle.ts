// Luật trò Thế giới hậu tận thế. Thuần tính toán như engine.ts; phần hỏi đáp dùng chung với hai trò trước.
import {
  BREAK, BUILDS, CITADEL_FIRST, CITADEL_LAND, FISH, FOOD, FOOD_SEASONS, GALE, HARVEST, JOBS, LAND, MAX_ACTS, PER_BUILD, POINTS, RUIN_FOOD, SEA, SEASONS, SEASON_SECS,
  SOLO_COLORS, START_FOOD, TEAMS, UPKEEP, type BuildId, type FishId, type Job, type Rarity, type Season,
} from "./config";
import { grade, newPlayer, rand, rankBy, RuleError, uniqueName, type AnswerResult, type Core, type Mode, type Player, type Question } from "./engine";
import { bestSpot, isCoast, isWalled, K, key, NEAR, parse, spots, type Cells, type Spot, type Tool } from "./isle-map";

export type Settler = Player & { job: Job; acts: number; joined: number; caught: Partial<Record<FishId, number>> };
export type Isle = { id: number; name: string; color: string; food: number; x: number; y: number; work: number };
export type IsleState = Core & {
  game: "isle"; players: Record<string, Settler>; teams: Isle[];
  R: number; cells: Cells;
  season: Season; seasonEnd: number; roll: { season: Season; until: number } | null;
  /** Lúc bão mùa hạ đổ bộ; null nếu mùa này không có hoặc bão đã qua. */
  gale: number | null; warned: boolean;
  /** Các ô đổi từ lần gửi trước. */
  dirty: Set<string>;
};
export type WorkResult = AnswerResult & { fish?: FishId; first?: boolean; food?: true; acts?: number };

export function newGame(mode: Mode, minutes: number, seed: number): IsleState {
  const s: IsleState = {
    game: "isle", phase: "lobby", paused: false, mode, minutes, t: 0, end: minutes * 60, players: {}, teams: [], rng: seed >>> 0, nextId: 1, events: [],
    R: SEA.minR, cells: new Map(), season: "spring", seasonEnd: 0, roll: null, gale: null, warned: false, dirty: new Set(),
  };
  if (mode === "team") for (const x of TEAMS) addIsle(s, x.name, x.color);
  return s;
}
const addIsle = (s: IsleState, name: string, color: string) => {
  const x: Isle = { id: s.nextId++, name, color, food: 0, x: 0, y: 0, work: 0 };
  s.teams.push(x);
  return x;
};
const list = (s: IsleState) => Object.values(s.players);
export const members = (s: IsleState, team: number) => list(s).filter((p) => p.team === team);
export const isleOf = (s: IsleState, p: Player) => s.teams.find((x) => x.id === p.team)!;
const heads = (s: IsleState, x: Isle) => Math.max(1, members(s, x.id).length);
const put = (s: IsleState, x: number, y: number, owner: number, kind: number) => { s.cells.set(key(x, y), [owner, kind]); s.dirty.add(key(x, y)); };

export function join(s: IsleState, id: string, name: string): Settler {
  if (s.phase === "ended") throw new RuleError("Trận đã kết thúc.");
  const unique = uniqueName(list(s), name);
  const x = s.mode === "solo" ? addIsle(s, unique, SOLO_COLORS[s.teams.length % SOLO_COLORS.length])
    : [...s.teams].sort((a, b) => members(s, a.id).length - members(s, b.id).length)[0];
  // Chia nghề lần lượt để đội nào cũng có đủ ba nghề ngay từ đầu; chơi một mình thì bắt đầu bằng câu cá.
  const jobs = Object.keys(JOBS) as Job[];
  const p: Settler = { ...newPlayer(id, unique, x.id), job: jobs[members(s, x.id).length % jobs.length], acts: 0, joined: s.t, caught: {} };
  s.players[id] = p;
  if (s.phase === "running" && s.mode === "solo") settleSolo(s, x);
  return p;
}
export function leave(s: IsleState, id: string) {
  const p = s.players[id];
  if (!p) return;
  delete s.players[id];
  if (s.mode !== "solo") return;
  s.teams = s.teams.filter((x) => x.id !== p.team);
  for (const [k, [owner]] of s.cells) if (owner === p.team) { s.cells.delete(k); s.dirty.add(k); }
}

export function start(s: IsleState) {
  if (s.phase !== "lobby") throw new RuleError("Trận đã bắt đầu rồi.");
  const n = list(s).length;
  if (!n) throw new RuleError("Chưa có học sinh nào trong phòng.");
  s.teams = s.teams.filter((x) => members(s, x.id).length > 0);
  if (s.mode === "solo") for (const x of s.teams) settleSolo(s, x);
  else {
    s.R = Math.max(SEA.minR, Math.ceil((Math.sqrt(SEA.perPlayer * n) - 1) / 2));
    const d = Math.round(s.R * 0.6);
    const corners: Spot[] = [[-d, -d], [d, d], [d, -d], [-d, d]];
    s.teams.forEach((x, i) => settle(s, x, ...corners[i], true));
    // Đảo hoang nằm cách đều các đội.
    for (const [x, y] of [[0, 0], [-1, 0], [0, -1]]) put(s, x, y, 0, x || y ? K.wild : K.wildRuin);
    for (const [a, b] of NEAR) { put(s, a * d, b * d, 0, K.wildRuin); put(s, a * (d - 1), b * (d - 1), 0, K.wild); }
  }
  s.phase = "running";
  s.seasonEnd = seasonLength(s);
  s.events.push({ k: "start", text: "Dựng lại thế giới thôi!" });
}
function settle(s: IsleState, x: Isle, cx: number, cy: number, wide: boolean) {
  x.x = cx; x.y = cy; x.food = START_FOOD * heads(s, x);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (wide || !a || !b) put(s, cx + a, cy + b, x.id, a || b ? K.land : K.core);
}
/** Chơi cá nhân: mỗi em một đảo, xếp xoắn ốc từ giữa ra; em vào trễ lấy chỗ trống gần nhất. */
function settleSolo(s: IsleState, x: Isle) {
  const g = SEA.soloGap;
  for (let ring = 0; ; ring++) for (let i = -ring; i <= ring; i++) for (let j = -ring; j <= ring; j++) {
    if (Math.max(Math.abs(i), Math.abs(j)) !== ring) continue;
    const cx = i * g, cy = j * g;
    let free = true;
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (s.cells.has(key(cx + a, cy + b))) free = false;
    if (!free) continue;
    s.R = Math.max(s.R, ring * g + 4);
    settle(s, x, cx, cy, false);
    if (!s.cells.has(key(cx + 3, cy + 3))) put(s, cx + 3, cy + 3, 0, K.wildRuin);
    return;
  }
}
export function finish(s: IsleState) {
  if (s.phase !== "running") return;
  s.phase = "ended"; s.paused = false; s.roll = null; s.gale = null;
  const w = teamRanks(s)[0]?.team;
  s.events.push({ k: "end", team: w?.id, text: w ? `${w.name} có hòn đảo phồn thịnh nhất!` : "Hết giờ!" });
}

// ---- Bốn mùa ----
function seasonLength(s: IsleState) {
  const base = Math.min(SEASON_SECS.max, Math.max(SEASON_SECS.min, s.end * SEASON_SECS.share));
  return Math.round(base * (1 + SEASON_SECS.jitter * (rand(s) * 2 - 1)));
}
export function advance(s: IsleState, dt: number) {
  while (dt > 1e-6 && s.phase === "running" && !s.paused) {
    const d = Math.min(dt, 0.5);
    dt -= d; s.t += d;
    if (s.t >= s.end) return finish(s);
    if (s.roll && s.t >= s.roll.until) turn(s, s.roll.season);
    else if (!s.roll && s.t >= s.seasonEnd) {
      feast(s);
      // Không ra lại mùa vừa qua, để mùa đông không kéo dài.
      const next = (Object.keys(SEASONS) as Season[]).filter((x) => x !== s.season);
      s.roll = { season: next[Math.floor(rand(s) * next.length)], until: s.t + SEASON_SECS.roll };
      s.events.push({ k: "roll", text: "Gieo xúc xắc chọn mùa!" });
    }
    if (s.gale !== null && !s.warned && s.t >= s.gale - GALE.warn) {
      s.warned = true;
      s.events.push({ k: "storm", text: "Bão sắp tới! Ô ven biển có tường che thì không sao" });
    }
    if (s.gale !== null && s.t >= s.gale) gale(s);
  }
}
function turn(s: IsleState, season: Season) {
  s.season = season; s.roll = null; s.warned = false;
  const len = seasonLength(s);
  s.seasonEnd = s.t + len;
  s.gale = season === "summer" ? s.t + len * (GALE.from + (GALE.to - GALE.from) * rand(s)) : null;
  if (s.gale !== null && s.gale > s.end - 20) s.gale = null; // sát giờ thì không còn kịp sửa
  s.events.push({ k: "season", text: `Mùa ${SEASONS[season].name}: ${SEASONS[season].desc}` });
  if (season === "autumn") for (const x of s.teams) x.food += Math.round(tally(s, x).good * HARVEST);
}
/** Lương thực đảo cần cho cuối mùa này. */
export function needOf(s: IsleState, x: Isle, t = tally(s, x)): number {
  return Math.round(t.land * UPKEEP * SEASONS[s.season].eat * (1 - PER_BUILD * t.store));
}
function feast(s: IsleState) {
  for (const x of s.teams) {
    const t = tally(s, x), need = needOf(s, x, t);
    if (x.food >= need) { x.food -= need; continue; }
    const n = breakLand(s, x, Math.ceil(t.land * BREAK.hunger * (1 - x.food / need)), false);
    x.food = 0;
    s.events.push({ k: "hungry", team: x.id, text: `${x.name} thiếu ăn${n ? `, ${n} ô bị bỏ hoang` : ""}` });
  }
}
function gale(s: IsleState) {
  s.gale = null;
  for (const x of s.teams) {
    const n = breakLand(s, x, Math.ceil(tally(s, x).land * BREAK.storm), true);
    s.events.push({ k: n ? "gale" : "safe", team: x.id, text: n ? `Bão làm hư ${n} ô của ${x.name}` : `Tường thành che trọn ${x.name}` });
  }
}
/** Chỉ ô trống ven biển mới hư. Công trình và lõi thành luôn an toàn. */
function breakLand(s: IsleState, x: Isle, n: number, wind: boolean): number {
  const pool: Spot[] = [];
  for (const [k, [o, kind]] of s.cells) {
    const [a, b] = parse(k);
    if (o === x.id && kind === K.land && isCoast(s.cells, a, b) && !(wind && isWalled(s.cells, a, b, x.id))) pool.push([a, b]);
  }
  const hit = Math.min(n, pool.length);
  for (let i = 0; i < hit; i++) { const [[a, b]] = pool.splice(Math.floor(rand(s) * pool.length), 1); put(s, a, b, x.id, K.broken); }
  return hit;
}

// ---- Điểm ----
export type Tally = { land: number; good: number; broken: number; dock: number; store: number; wall: number; ruin: number; level: number };
export function tally(s: IsleState, x: Isle): Tally {
  const t: Tally = { land: 0, good: 0, broken: 0, dock: 0, store: 0, wall: 0, ruin: 0, level: 0 };
  for (const [owner, kind] of s.cells.values()) {
    if (owner !== x.id) continue;
    t.land++;
    if (kind === K.broken) t.broken++; else t.good++;
    if (kind === K.dock) t.dock++; else if (kind === K.store) t.store++; else if (kind === K.wall) t.wall++; else if (kind === K.ruin) t.ruin++;
    else if (kind >= K.core) t.level = kind - K.core;
  }
  return t;
}
/** Tổng số lượt mỗi thành viên phải góp để thành đạt tới cấp này. */
const worksTo = (level: number) => { let n = 0; for (let k = 1; k <= level; k++) n += CITADEL_FIRST + k; return n; };
export const workNeed = (s: IsleState, x: Isle, level: number) => (CITADEL_FIRST + level + 1) * heads(s, x);
/** Số ô lành đảo phải có trước khi xây tiếp cấp sau cấp này. */
export const landNeed = (s: IsleState, x: Isle, level: number) => (level + 1) * CITADEL_LAND * heads(s, x);
/** Điểm tính theo mỗi bạn (nhân 10), để đội đông hơn không có lợi. Em vào trễ chỉ tính phần thời gian đã chơi. */
export function scoreOf(s: IsleState, x: Isle, t = tally(s, x)): number {
  const crew = s.mode === "solo" || !s.t ? heads(s, x) : Math.max(0.5, members(s, x.id).reduce((n, p) => n + 1 - p.joined / s.t, 0));
  const own = t.good * POINTS.land + (t.dock + t.store + t.wall) * POINTS.build + t.ruin * POINTS.ruin + Math.min(x.food, t.land * UPKEEP * FOOD_SEASONS) * POINTS.food;
  return Math.round((own / crew + worksTo(t.level) * POINTS.work) * 10);
}
export function teamRanks(s: IsleState): { team: Isle; tally: Tally; score: number; rank: number }[] {
  const rows = s.teams.map((team) => { const t = tally(s, team); return { team, tally: t, score: s.phase === "lobby" ? 0 : scoreOf(s, team, t), rank: 0 }; }).sort((a, b) => b.score - a.score);
  rows.forEach((r, i) => { r.rank = i && r.score === rows[i - 1].score ? rows[i - 1].rank : i + 1; });
  return rows;
}
/** Chơi đội thì xếp theo số việc đã làm cho đảo (nghề nào cũng tính như nhau), chơi cá nhân thì theo điểm của đảo. */
export function playerRanks(s: IsleState, teams = teamRanks(s)): { p: Settler; rank: number }[] {
  const score = new Map(teams.map((r) => [r.team.id, r.score]));
  return rankBy(list(s), (p) => (s.mode === "solo" ? score.get(p.team) ?? 0 : p.earned));
}

// ---- Việc của học sinh ----
export function setJob(s: IsleState, p: Settler, job: unknown) {
  if (typeof job === "string" && Object.hasOwn(JOBS, job) && s.phase !== "ended") p.job = job as Job;
}
function draw(s: IsleState): FishId {
  const { odds, pool } = SEASONS[s.season];
  let r = rand(s) * 100, rarity: Rarity = "common";
  for (const [k, w] of Object.entries(odds) as [Rarity, number][]) { if (r < w) { rarity = k; break; } r -= w; }
  const fit = pool.filter((f) => FISH[f].rarity === rarity);
  return fit[Math.floor(rand(s) * fit.length)];
}
export function answer(s: IsleState, p: Settler, n: number, choice: number, qs: Question[]): WorkResult | null {
  const r = grade(s, p, n, choice, qs);
  if (!r?.ok) return r;
  if (p.job !== "fisher" && p.acts < MAX_ACTS) return { ...r, gain: 0, acts: ++p.acts };
  const x = isleOf(s, p), fish = draw(s);
  const gain = Math.max(1, Math.round(FOOD[FISH[fish].rarity] * SEASONS[s.season].fish * (1 + PER_BUILD * tally(s, x).dock)));
  const first = !p.caught[fish];
  p.caught[fish] = (p.caught[fish] ?? 0) + 1;
  x.food += gain; p.earned++;
  return { ...r, gain, fish, first, food: true };
}

/** Lương thực phải trả cho một lượt. */
export function priceOf(s: IsleState, x: Isle, tool: Tool, t = tally(s, x)): number {
  const n = heads(s, x), rule = SEASONS[s.season];
  if (tool === "land") return Math.max(1, Math.round((LAND.price + (LAND.perTile * t.land) / n) * rule.land));
  return Math.max(1, Math.round((BUILDS[tool].price + BUILDS[tool].perHead * n) * rule.build));
}
export const countOf = (t: Tally, id: BuildId) => (id === "citadel" ? t.level : t[id]);

/** Dùng một lượt. Không gửi ô thì máy chủ chọn giúp. */
export function act(s: IsleState, p: Settler, tool: Tool, x?: number, y?: number): string {
  if (s.phase !== "running" || s.paused) throw new RuleError("Trận đang tạm dừng.");
  if (tool !== "land" && !Object.hasOwn(BUILDS, tool)) throw new RuleError("Không có việc này.");
  if (p.job !== (tool === "land" ? "digger" : "builder")) throw new RuleError("Việc này của nghề khác.");
  if (p.acts < 1) throw new RuleError("Em trả lời đúng một câu để có lượt nhé.");
  const isle = isleOf(s, p), t = tally(s, isle), reach = SEASONS[s.season].reach;
  if (tool !== "land" && countOf(t, tool) >= BUILDS[tool].max) throw new RuleError("Đảo đã xây đủ món này.");
  if (tool === "citadel" && t.good < landNeed(s, isle, t.level)) throw new RuleError(`Đảo cần ${landNeed(s, isle, t.level)} ô lành mới xây tiếp thành được.`);
  const at = x === undefined || y === undefined ? bestSpot(s.cells, s.R, isle.id, tool, reach) : spots(s.cells, s.R, isle.id, tool, reach).find((o) => o[0] === x && o[1] === y);
  if (!at) throw new RuleError(x === undefined ? "Chưa có ô nào hợp. Em chọn việc khác nhé." : "Ô này không làm được, em chọn ô đang sáng.");
  const [ax, ay] = at, fix = tool === "land" && s.cells.has(key(ax, ay));
  const price = fix ? 0 : priceOf(s, isle, tool, t);
  if (isle.food < price) throw new RuleError(`Đảo còn ${isle.food} lương thực, việc này cần ${price}. Em đi câu cá giúp đảo nhé.`);
  isle.food -= price; p.acts--; p.earned++;
  if (fix) { put(s, ax, ay, isle.id, K.land); return "Đã sửa xong ô hư!"; }
  if (tool === "land") { put(s, ax, ay, isle.id, K.land); return reachOut(s, isle, ax, ay) ?? "Đảo rộng thêm một ô!"; }
  if (tool !== "citadel") { put(s, ax, ay, isle.id, K[tool]); return `Đã xây ${BUILDS[tool].name.toLowerCase()}!`; }
  if (++isle.work < workNeed(s, isle, t.level)) return "Đã góp một lượt xây thành!";
  isle.work = 0;
  put(s, ax, ay, isle.id, K.core + t.level + 1);
  s.events.push({ k: "engine", team: isle.id, text: `${isle.name} xây thành lên cấp ${t.level + 1}` });
  return `Thành lên cấp ${t.level + 1}!`;
}
/** Ô mới chạm đảo hoang thì cả đảo đó về đội mình; chạm rìa thì biển rộng ra. */
function reachOut(s: IsleState, isle: Isle, x: number, y: number): string | null {
  let msg: string | null = null;
  const queue: Spot[] = [[x, y]];
  while (queue.length) {
    const [a, b] = queue.pop()!;
    for (const [i, j] of NEAR) {
      const c = s.cells.get(key(a + i, b + j));
      if (!c || c[0] !== 0) continue;
      put(s, a + i, b + j, isle.id, c[1] === K.wildRuin ? K.ruin : K.land);
      queue.push([a + i, b + j]);
      if (c[1] === K.wildRuin) {
        const gift = RUIN_FOOD * heads(s, isle);
        isle.food += gift;
        msg = `Tìm thấy phế tích, có ${gift} lương thực đóng hộp!`;
        s.events.push({ k: "claim", team: isle.id, text: `${isle.name} khám phá một phế tích` });
      }
    }
  }
  if (Math.max(Math.abs(x), Math.abs(y)) >= s.R - 1 && s.R < SEA.max) {
    s.R += SEA.grow;
    s.events.push({ k: "grow", text: "Biển rộng thêm! Bản đồ vừa mở rộng" });
  }
  return msg;
}
