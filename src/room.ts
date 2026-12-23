// Một phòng chơi = một Durable Object: giữ kết nối, chạy đồng hồ, lưu trạng thái.
import { DurableObject } from "cloudflare:workers";
import { ITEMS, MAX_PLAYERS, ROUTES, type Game, type ItemId } from "./config";
import * as E from "./engine";
import * as F from "./fish";
import { fishViews } from "./fish-view";
import * as I from "./isle";
import type { Tool } from "./isle-map";
import { isleMap, isleViews } from "./isle-view";
import type { BaseWorld, CarView, ClientMsg, HostTick, Report, ScreenTick, ServerMsg, StudentTick, World } from "./protocol";

const HOUR = 3600_000;
const SAVE_EVERY = 3; // giây
type AnyState = E.State | F.FishState | I.IsleState;
const isFish = (s: AnyState): s is F.FishState => s.game === "fish";
const isIsle = (s: AnyState): s is I.IsleState => s.game === "isle";
/** Những việc trò nào cũng có, cùng tên trong cả ba file luật. */
type Rules = {
  newGame(mode: E.Mode, minutes: number, seed: number): AnyState;
  join(s: AnyState, id: string, name: string): E.Player;
  leave(s: AnyState, id: string): void;
  start(s: AnyState): void;
  finish(s: AnyState): void;
  advance(s: AnyState, dt: number): void;
  answer(s: AnyState, p: E.Player, n: number, choice: number, qs: E.Question[]): F.CatchResult | I.WorkResult | null;
  playerRanks(s: AnyState): { p: E.Player; rank: number }[];
};
const RULES = { race: E, fish: F, isle: I } as unknown as Record<Game, Rules>;
const rulesOf = (s: AnyState) => RULES[s.game ?? "race"];
type Attach = { role: "new" | "student" | "host" | "screen"; id?: string; tries: number };

export class Room extends DurableObject<Env> {
  private s: AnyState | null = null;
  private qs: E.Question[] = [];
  private pin = "";
  private token = "";
  private last = 0;
  private unsaved = 0;
  private ticks = 0;
  private timer: ReturnType<typeof setInterval> | null = null;
  private wrongCodes = 0;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
    ctx.blockConcurrencyWhile(async () => {
      const m = await ctx.storage.get(["state", "qs", "pin", "token"]);
      if (!m.has("state")) return;
      this.s = m.get("state") as AnyState;
      this.qs = m.get("qs") as E.Question[];
      this.pin = m.get("pin") as string;
      this.token = m.get("token") as string;
      this.runClock(); // máy chủ vừa khởi động lại giữa trận thì chạy tiếp
    });
  }

  /** Trả về null nếu mã PIN này đang có phòng khác dùng. */
  async create(pin: string, qs: E.Question[], mode: E.Mode, minutes: number, game: Game): Promise<string | null> {
    if (this.s) return null;
    this.s = RULES[game].newGame(mode, minutes, crypto.getRandomValues(new Uint32Array(1))[0]);
    this.qs = qs;
    this.pin = pin;
    this.token = crypto.randomUUID();
    await this.ctx.storage.put({ state: this.s, qs, pin, token: this.token });
    await this.ctx.storage.setAlarm(Date.now() + 4 * HOUR);
    return this.token;
  }

  /** Tên trò nếu phòng còn mở, null nếu không có phòng hoặc trận đã xong. */
  async open(): Promise<Game | null> {
    return this.s && this.s.phase !== "ended" ? (this.s.game ?? "race") : null;
  }

  async report(token: string): Promise<Report | null> {
    const s = this.s;
    if (!s || !same(token, this.token)) return null;
    const names = new Map(s.teams.map((x) => [x.id, x.name]));
    return {
      game: s.game ?? "race", mode: s.mode, minutes: s.minutes, playedSecs: Math.round(s.t),
      teams: isFish(s) || isIsle(s) ? (isFish(s) ? F.teamRanks(s) : I.teamRanks(s)).map(({ team, score, rank }) => ({ name: team.name, score, rank }))
        : E.ranking(s).map((x, i) => ({ name: x.name, score: Math.round(x.dist), rank: i + 1 })),
      players: rulesOf(s).playerRanks(s).map(({ p, rank }) => ({ id: p.id, name: p.name, team: names.get(p.team) ?? "", ok: p.ok, bad: p.bad, coins: p.coins, earned: p.earned, rank, log: p.log })),
      questions: this.qs.map((q) => ({ text: q.text, answer: q.options[q.correct] })),
    };
  }

  override async fetch(): Promise<Response> {
    const pair = new WebSocketPair();
    if (!this.s) {
      // Trình duyệt không đọc được mã 404 của WebSocket nên sẽ nối lại mãi. Phải nhận kết nối rồi báo phòng đã đóng.
      pair[1].accept();
      send(pair[1], { t: "bye", text: "Phòng này đã đóng.", retry: false, gone: true });
      pair[1].close(4000, "bye");
      return new Response(null, { status: 101, webSocket: pair[0] });
    }
    this.ctx.acceptWebSocket(pair[1]);
    pair[1].serializeAttachment({ role: "new", tries: 0 } satisfies Attach);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  override async alarm() { await this.shut("Phòng này đã đóng."); }

  /** Giáo viên dừng hẳn game: cả lớp về chỗ nhập mã, tên và kết quả bị xóa ngay. */
  async stop(token: string): Promise<boolean> {
    if (!this.s) return true;
    if (!same(token, this.token)) return false;
    await this.shut("Thầy cô đã dừng game này.");
    return true;
  }

  private async shut(text: string) {
    for (const ws of this.ctx.getWebSockets()) this.bye(ws, text, false, true);
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.s = null;
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }

  override async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    if (typeof raw !== "string" || raw.length > 2000 || !this.s) return;
    let m: ClientMsg;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== "object") return;
    const a = ws.deserializeAttachment() as Attach;
    this.catchUp();
    if (m.t === "hello") return this.hello(ws, a, m);
    if (a.role === "host") return this.hostSays(m);
    if (a.role === "student") this.studentSays(ws, a.id!, m);
  }

  override async webSocketClose(ws: WebSocket) { this.dropped(ws); }
  override async webSocketError(ws: WebSocket) { this.dropped(ws); }
  private dropped(ws: WebSocket) {
    ws.serializeAttachment({ role: "new", tries: 0 } satisfies Attach); // không còn tính là đang online
    if (this.s && this.s.phase !== "running") this.broadcast();
  }

  private hello(ws: WebSocket, a: Attach, m: Extract<ClientMsg, { t: "hello" }>) {
    const s = this.s!;
    if (a.role !== "new") return;
    if (m.role === "host") {
      if (!same(String(m.token), this.token)) return this.bye(ws, "Máy này không có quyền điều khiển phòng.", false);
      ws.serializeAttachment({ role: "host", tries: 0 } satisfies Attach);
    } else if (m.role === "screen") {
      ws.serializeAttachment({ role: "screen", tries: 0 } satisfies Attach);
    } else {
      const p = m.code !== undefined ? this.rejoin(ws, a, String(m.code)) : this.enroll(ws, m.name);
      if (!p) return;
      for (const old of this.ctx.getWebSockets()) {
        const o = old.deserializeAttachment() as Attach;
        if (old !== ws && o.role === "student" && o.id === p.id) this.bye(old, "Em đã vào phòng trên máy khác.", false);
      }
      ws.serializeAttachment({ role: "student", id: p.id, tries: 0 } satisfies Attach);
      send(ws, { t: "you", code: p.id, name: p.name });
      this.sendQuestion(ws, p);
    }
    this.sendMap(ws);
    if (s.phase === "running") this.sendTick(ws);
    else this.broadcast();
  }

  private rejoin(ws: WebSocket, a: Attach, code: string): E.Player | null {
    const p = Object.hasOwn(this.s!.players, code) ? this.s!.players[code] : undefined;
    // Chặn dò mã: 5 lần sai mỗi kết nối, 200 lần sai mỗi phòng.
    if (p && this.wrongCodes < 200) return p;
    this.wrongCodes++;
    if (++a.tries >= 5) { this.bye(ws, "Sai mã quá nhiều lần. Em hỏi thầy cô mã của mình nhé.", false); return null; }
    ws.serializeAttachment(a);
    send(ws, { t: "toast", ok: false, text: "Không có mã này trong phòng.", item: "code" });
    return null;
  }

  private enroll(ws: WebSocket, raw: unknown): E.Player | null {
    const s = this.s!;
    const name = String(raw ?? "").normalize("NFC").replace(/[\p{C}\s]+/gu, " ").trim().slice(0, 20);
    if (!name) { send(ws, { t: "toast", ok: false, text: "Em nhập tên đã nhé.", item: "code" }); return null; }
    if (Object.keys(s.players).length >= MAX_PLAYERS) { this.bye(ws, `Phòng đã đủ ${MAX_PLAYERS} người.`, false); return null; }
    let id: string;
    do id = String(1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000)); while (s.players[id]);
    try {
      const p = rulesOf(s).join(s, id, name);
      if (isIsle(s) && s.mode === "solo" && s.phase === "running") this.sendMap(); // thêm một đảo mới
      this.save();
      return p;
    } catch (e) { this.bye(ws, (e as Error).message, false); return null; }
  }

  private hostSays(m: ClientMsg) {
    const s = this.s!;
    if (m.t === "kick") {
      for (const ws of this.ctx.getWebSockets()) {
        if ((ws.deserializeAttachment() as Attach).id === m.id) this.bye(ws, "Thầy cô đã mời em ra khỏi phòng.", false);
      }
      rulesOf(s).leave(s, String(m.id));
    } else if (m.t === "host") {
      if (m.do === "start") {
        try { rulesOf(s).start(s); } catch (e) { return this.toHosts({ t: "toast", ok: false, text: (e as Error).message }); }
        this.sendMap();
        for (const [ws, p] of this.students()) this.sendQuestion(ws, p);
      }
      if (m.do === "pause" && s.phase === "running") s.paused = true;
      if (m.do === "resume" && s.paused) {
        s.paused = false;
        this.last = Date.now();
        for (const [ws, p] of this.students()) this.sendQuestion(ws, p);
      }
      if (m.do === "end") rulesOf(s).finish(s);
      this.runClock();
    }
    this.save();
    this.broadcast();
  }

  private studentSays(ws: WebSocket, id: string, m: ClientMsg) {
    const s = this.s!;
    const p = s.players[id];
    if (!p) return;
    if (m.t === "next") return this.sendQuestion(ws, p);
    if (m.t === "vote") return isFish(s) || isIsle(s) ? undefined : E.vote(s, p, m.choice);
    if (m.t === "answer") {
      const r = rulesOf(s).answer(s, p, m.n, Number(m.choice), this.qs);
      if (r) send(ws, { t: "result", n: m.n, ...r });
      if (r?.ok) this.sendQuestion(ws, p);
      else if (!r) this.sendQuestion(ws, p); // máy em bị lệch câu: gửi lại câu hiện tại
      this.sendTick(ws);
    }
    if (m.t === "job" && isIsle(s)) { I.setJob(s, p as I.Settler, m.job); this.sendTick(ws); }
    if (m.t === "act" && isIsle(s)) {
      this.attempt(ws, m.tool, () => I.act(s, p as I.Settler, m.tool as Tool, m.x, m.y));
    }
    if (m.t === "buy" && !isIsle(s)) {
      if (!isFish(s) && !Object.hasOwn(ITEMS, m.item)) return;
      this.attempt(ws, m.item, () => (isFish(s) ? F.buy(s, p as F.Fisher, m.item as F.FishItem, m.target) : E.buy(s, p, m.item as ItemId, m.target)));
    }
  }

  /** Làm một việc theo luật rồi báo kết quả cho em đó; luật từ chối thì báo lý do. */
  private attempt(ws: WebSocket, item: string, go: () => string) {
    try { send(ws, { t: "toast", ok: true, item, text: go() }); }
    catch (e) {
      if (!(e instanceof E.RuleError)) throw e;
      send(ws, { t: "toast", ok: false, item, text: e.message });
    }
    this.sendTick(ws);
  }

  /** Gửi cả bản đồ của trò 3: cho một máy vừa vào, hoặc cho mọi máy khi có đảo mới. */
  private sendMap(to?: WebSocket) {
    const s = this.s!;
    if (!isIsle(s) || s.phase === "lobby") return;
    const raw = JSON.stringify(isleMap(s));
    for (const ws of to ? [to] : this.ctx.getWebSockets()) {
      const { role } = ws.deserializeAttachment() as Attach;
      if (role === "student" || role === "screen") sendRaw(ws, raw);
    }
  }

  private sendQuestion(ws: WebSocket, p: E.Player) {
    E.nextQuestion(this.s!, p, this.qs);
    if (!p.q || this.s!.phase !== "running") return;
    const q = this.qs[p.q.qi];
    send(ws, { t: "q", n: p.q.n, text: q.text, opts: p.q.perm.map((i) => q.options[i]) });
  }

  // ---- Đồng hồ ----
  private runClock() {
    const on = this.s?.phase === "running" && !this.s.paused;
    if (on && !this.timer) {
      this.last = Date.now();
      this.timer = setInterval(() => this.beat(), 1000);
    } else if (!on && this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /** Đưa trận tới đúng thời điểm hiện tại trước khi xử lý thao tác. */
  private catchUp() {
    if (!this.timer || !this.s) return;
    const now = Date.now();
    const dt = Math.min(5, (now - this.last) / 1000);
    rulesOf(this.s).advance(this.s, dt);
    this.last = now;
  }

  private beat() {
    this.catchUp();
    const s = this.s;
    if (!s) return;
    if (s.phase === "ended") {
      this.runClock();
      this.save();
      // Tên học sinh tự xóa sau 6 giờ, đủ để giáo viên tải báo cáo.
      this.ctx.waitUntil(this.ctx.storage.setAlarm(Date.now() + 6 * HOUR));
    } else if (++this.unsaved >= SAVE_EVERY) this.save();
    this.broadcast();
  }

  private save() {
    this.unsaved = 0;
    this.ctx.waitUntil(this.ctx.storage.put("state", { ...this.s!, events: [] }));
  }

  // ---- Gửi dữ liệu ----
  private *students(): Generator<[WebSocket, E.Player]> {
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment() as Attach;
      const p = a.role === "student" && this.s!.players[a.id!];
      if (p) yield [ws, p];
    }
  }
  private toHosts(m: ServerMsg) {
    for (const ws of this.ctx.getWebSockets()) if ((ws.deserializeAttachment() as Attach).role === "host") send(ws, m);
  }

  private broadcast() {
    const s = this.s!;
    const v = this.views();
    const slowBeat = s.phase === "running" && this.ticks++ % 2 === 1; // máy giáo viên cập nhật 2 giây một lần
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment() as Attach;
      if (a.role === "host" && slowBeat && !s.events.length) continue;
      v.send(ws, a);
    }
    s.events = [];
    if (isFish(s)) s.splash = [];
    if (isIsle(s)) s.dirty.clear();
  }
  private sendTick(ws: WebSocket) {
    this.views([]).send(ws, ws.deserializeAttachment() as Attach);
  }

  private views(ev = this.s!.events) {
    const s = this.s!;
    const base: BaseWorld = { t: "tick", game: s.game ?? "race", phase: s.phase, paused: s.paused, mode: s.mode, left: Math.max(0, Math.ceil(s.end - s.t)), ev };
    let screen = "", host = "";
    if (isFish(s) || isIsle(s)) {
      const v = isFish(s) ? fishViews(s, base, this.pin) : isleViews(s, base, this.pin);
      return {
        send: (ws: WebSocket, a: Attach) => {
          if (a.role === "student") { const p = s.players[a.id!]; if (p) send(ws, v.student(p as F.Fisher & I.Settler)); }
          else if (a.role === "screen") sendRaw(ws, (screen ||= JSON.stringify(v.screen())));
          else if (a.role === "host") sendRaw(ws, (host ||= JSON.stringify(this.hostView(base, v.standings(), v.ranks))));
        },
      };
    }
    const order = E.ranking(s);
    const rankOf = new Map(order.map((x, i) => [x.id, i + 1]));
    const members = new Map<number, number>();
    for (const p of Object.values(s.players)) members.set(p.team, (members.get(p.team) ?? 0) + 1);
    const ranks = E.playerRanks(s);
    const rankById = new Map(ranks.map((r) => [r.p.id, r.rank]));
    const car = (x: E.Team): CarView => ({
      id: x.id, name: x.name, color: x.color, dist: round(x.dist, 2), speed: s.phase === "running" ? Math.round(E.speedOf(s, x)) : 0,
      engine: x.engine, treads: x.treads, slow: x.slow?.kind ?? null, boost: s.t < x.boostUntil, shield: x.shield,
      immune: s.t < x.immuneUntil, route: x.route, inStorm: s.storm !== null && x.dist < s.storm, stormShield: s.t < x.stormShieldUntil,
    });
    const world: World = {
      ...base, game: "race", track: s.track,
      fork: s.fork && {
        opts: s.fork.opts.map((r) => ({ name: ROUTES[r].name, hint: ROUTES[r].hint })), resolved: s.fork.resolved,
        left: Math.max(0, Math.ceil((s.fork.resolved ? s.fork.branchEnd : s.fork.voteEnd) - s.t)),
      },
      storm: s.storm === null ? null : round(s.storm, 2),
    };
    const teamCache = new Map<number, Pick<StudentTick, "car" | "rivals">>();
    const teamView = (x: E.Team) => {
      let v = teamCache.get(x.id);
      if (!v) {
        const i = rankOf.get(x.id)! - 1;
        // Chơi cá nhân thì chỉ cho nhắm xe đầu đoàn và các xe sát mình, danh sách 50 xe không bấm nổi.
        const near = s.mode === "team" ? order : order.filter((_, j) => j === 0 || (j >= i - 2 && j <= i + 1));
        v = {
          car: {
            ...car(x), rank: i + 1, members: members.get(x.id) ?? 0,
            prices: { engine: E.priceOf(s, x, "engine"), treads: E.priceOf(s, x, "treads") }, fund: x.fund,
            ready: Object.fromEntries(Object.entries(x.ready).map(([k, t]) => [k, Math.max(0, Math.ceil(t! - s.t))])),
            streak: x.streak, need: E.streakNeeded(s, x.id), last: order.length > 1 && i === order.length - 1,
          },
          rivals: near.filter((o) => o !== x).map((o) => ({ ...car(o), rank: rankOf.get(o.id)! })),
        };
        teamCache.set(x.id, v);
      }
      return v;
    };
    return {
      send: (ws: WebSocket, a: Attach) => {
        if (a.role === "student") {
          const p = s.players[a.id!];
          if (!p) return;
          const me = { coins: p.coins, earned: p.earned, ok: p.ok, bad: p.bad, rank: rankById.get(p.id)!, of: ranks.length };
          send(ws, { ...world, me, ...teamView(E.teamOf(s, p)) } satisfies StudentTick);
        } else if (a.role === "screen") {
          screen ||= JSON.stringify({
            ...world, pin: this.pin, count: ranks.length, names: s.phase === "lobby" ? ranks.map((r) => r.p.name) : [],
            cars: (s.mode === "team" ? s.teams : order.slice(0, 5)).map((x) => ({ ...car(x), rank: rankOf.get(x.id)!, members: members.get(x.id) ?? 0 })),
            mines: s.mines.map(({ id, pos }) => ({ id, pos })),
            top: ranks.slice(0, 5).map(({ p, rank }) => {
              const x = E.teamOf(s, p);
              return { name: p.name, color: x.color, rank, score: s.mode === "team" ? p.earned : Math.round(x.dist) };
            }),
          } satisfies ScreenTick);
          sendRaw(ws, screen);
        } else if (a.role === "host") {
          host ||= JSON.stringify(this.hostView(base, order.slice(0, 5).map((x, i) => ({ name: x.name, color: x.color, score: Math.round(x.dist), rank: i + 1 })), ranks));
          sendRaw(ws, host);
        }
      },
    };
  }

  private hostView(world: BaseWorld, standings: HostTick["standings"], ranks: { p: E.Player; rank: number }[]): HostTick {
    const s = this.s!;
    const online = new Set<string>();
    for (const [, p] of this.students()) online.add(p.id);
    const stat = this.qs.map((_, qi) => ({ qi, ok: 0, total: 0 }));
    for (const { p } of ranks) for (const [qi, ok] of p.log) { stat[qi].total++; stat[qi].ok += ok; }
    return {
      ...world, pin: this.pin, minutes: s.minutes,
      standings,
      players: ranks.map(({ p, rank }) => {
        const x = s.teams.find((x) => x.id === p.team);
        return { id: p.id, name: p.name, team: s.mode === "team" ? (x?.name ?? "") : "", color: x?.color ?? (p as F.Fisher).color, online: online.has(p.id), ok: p.ok, bad: p.bad, coins: p.coins, earned: p.earned, rank };
      }),
      hard: stat.filter((q) => q.total >= 3 && q.ok < q.total).sort((a, b) => a.ok / a.total - b.ok / b.total).slice(0, 8),
    };
  }

  private bye(ws: WebSocket, text: string, retry: boolean, gone = false) {
    send(ws, { t: "bye", text, retry, gone });
    ws.serializeAttachment({ role: "new", tries: 9 } satisfies Attach);
    try { ws.close(4000, "bye"); } catch { /* đã đóng */ }
  }
}

const round = (v: number, d: number) => Math.round(v * 10 ** d) / 10 ** d;
function send(ws: WebSocket, m: ServerMsg) { sendRaw(ws, JSON.stringify(m)); }
function sendRaw(ws: WebSocket, m: string) {
  try { ws.send(m); } catch { /* máy đó vừa rớt mạng, webSocketClose sẽ lo */ }
}
function same(a: string, b: string): boolean {
  const e = new TextEncoder();
  const x = e.encode(a), y = e.encode(b);
  return x.byteLength === y.byteLength && crypto.subtle.timingSafeEqual(x, y);
}
