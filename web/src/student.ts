import { FISH, ITEMS, type Game, type ItemId, type Job } from "../../src/config";
import type { FishItem } from "../../src/fish";
import type { FishTick, IsleMap, IsleTick, ServerMsg, StudentTick } from "../../src/protocol";
import { dataUrl, ICONS, tankSVG } from "./art";
import { citadelSVG, FOOD_ICON } from "./brand/isle";
import { fishSVG } from "./brand/lake";
import * as Fish from "./fish-student";
import * as Isle from "./isle-student";
import { Net } from "./net";
import { Race } from "./race";
import { sfx } from "./sound";
import { $, clock, esc, logo, paint, vn } from "./ui";

const app = $("#app");
const COLORS = ["#f58b80", "#8fc1f5", "#ffd766", "#9bd3a2", "#dcb0e6", "#ffb98a"];
type Msg<T extends ServerMsg["t"]> = Extract<ServerMsg, { t: T }>;

let net: Net | null = null;
let race: Race | null = null;
let pin = new URLSearchParams(location.search).get("pin")?.replace(/\D/g, "").slice(0, 6) ?? "";
let code = "";
let name = "";
let view: "join" | "lobby" | "play" | "over" = "join";
let game: Game | "all" = "all";
let tick: StudentTick | FishTick | IsleTick | null = null;
/** Trò 3: bản đồ đảo, và cờ báo em vừa làm xong một việc trên đảo. */
let isle: Isle.Island | null = null, worked = false;
let q: Msg<"q"> | null = null;
let result: Msg<"result"> | null = null;
let picked = -1;
let nextTimer = 0;
let myVote = -1;
let news = "", newsUntil = 0;
/** Trò Câu cá: con cá đang kéo lên. Câu hỏi mới đợi trong `next` tới khi em xem xong cá. */
let haul: { stage: "bite" | "show"; coins: number; next: Msg<"q"> | null } | null = null;

const remember = (p: string) => { try { return localStorage.getItem(`ma-${p}`) ?? ""; } catch { return ""; } };
const keep = (p: string, c: string | null) => { try { c ? localStorage.setItem(`ma-${p}`, c) : localStorage.removeItem(`ma-${p}`); } catch { /* máy chặn lưu trữ thì em gõ mã khi vào lại */ } };

function toast(text: string, ok = false) {
  document.querySelector(".toast")?.remove();
  const el = Object.assign(document.createElement("div"), { className: `toast${ok ? " ok" : ""}`, textContent: text });
  el.setAttribute("role", "status");
  document.body.append(el);
  setTimeout(() => el.remove(), 2400);
}

// ---- Vào phòng ----
function showJoin(error = "", byCode = false) {
  view = "join";
  net?.close(); net = null; race?.destroy(); race = null; isle?.destroy(); isle = null; tick = q = result = haul = null;
  clearTimeout(nextTimer);
  app.className = "scene join";
  delete app.dataset.html;
  app.innerHTML = `${logo("h1", game)}
  <form class="plate" novalidate>
    ${error ? `<p class="error" role="alert">${esc(error)}</p>` : ""}
    <label class="field">Mã phòng<input class="code" type="text" name="pin" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="6 số" value="${esc(pin)}"></label>
    ${byCode
      ? `<label class="field">Mã 4 số của em<input class="code" type="text" name="code" inputmode="numeric" autocomplete="off" maxlength="4"></label>`
      : `<label class="field">Tên của em<input type="text" name="name" autocomplete="off" maxlength="20" value="${esc(name)}"></label>`}
    <button class="btn main big">Vào chơi</button>
    <button type="button" class="link" data-swap>${byCode ? "Em chưa vào phòng này lần nào" : "Em bị thoát ra, vào lại bằng mã 4 số"}</button>
  </form>`;
  const form = $<HTMLFormElement>("form");
  const inputs = [...form.querySelectorAll("input")];
  (inputs.find((i) => !i.value) ?? inputs[1]).focus();
  $("[data-swap]").onclick = () => { pin = inputs[0].value; showJoin("", !byCode); };
  form.onsubmit = async (e) => {
    e.preventDefault();
    pin = inputs[0].value.replace(/\D/g, "");
    const v = inputs[1].value.trim();
    if (!byCode) name = v;
    if (pin.length !== 6) return showJoin("Mã phòng gồm 6 số, em xem trên màn hình lớn nhé.", byCode);
    if (!v) return showJoin(byCode ? "Em nhập mã 4 số của mình nhé." : "Em nhập tên đã nhé.", byCode);
    $<HTMLButtonElement>("form .main").disabled = true;
    try {
      const r = await fetch(`/api/rooms/${pin}`);
      if (r.status === 404) return showJoin("Không có phòng này. Em kiểm tra lại mã phòng nhé.", byCode);
      if (r.ok) game = ((await r.json()) as { game: Game }).game;
    } catch { return showJoin("Máy em chưa vào được mạng. Em thử lại nhé.", byCode); }
    code = byCode ? v : "";
    connect();
  };
}

function connect() {
  net?.close();
  net = new Net(pin, () => (code ? { t: "hello", role: "student", code } : { t: "hello", role: "student", name }), on, (online) => {
    document.querySelector(".offline")?.remove();
    if (!online && view !== "join") document.body.insertAdjacentHTML("beforeend", `<p class="offline" role="alert">Mất mạng, đang nối lại… Xu của em vẫn còn.</p>`);
  });
}

function on(m: ServerMsg) {
  if (m.t === "you") { code = m.code; name = m.name; keep(pin, code); view = "lobby"; return; }
  if (m.t === "bye") { keep(pin, null); return showJoin(m.text, false); }
  if (m.t === "toast") {
    if (m.item === "code") { keep(pin, null); return showJoin(m.text, code !== ""); }
    toast(m.text, m.ok);
    if (tick?.game === "isle") worked = m.ok;
    if (m.ok && m.item) sfx(m.item === "engine" || m.item === "treads" ? "buy" : m.item);
    return;
  }
  if (m.t === "q") {
    if (q?.n === m.n) {
      // Máy chủ gửi lại đúng câu này: câu trả lời vừa rồi không được nhận (đang tạm dừng, đang gỡ dây), cho em chọn lại.
      if (!result && picked >= 0) { picked = -1; drawAsk(); }
      return;
    }
    if (haul) { haul.next = m; return; }
    if (result?.ok) { const hold = m; nextTimer = window.setTimeout(() => ask(hold), 700); } // kịp thấy mình đúng
    else ask(m);
    return;
  }
  if (m.t === "result") {
    result = m;
    sfx(m.ok ? "right" : "wrong");
    if (m.fish) {
      clearTimeout(nextTimer);
      haul = { stage: "bite", coins: tick ? wealth(tick) : 0, next: null };
      nextTimer = window.setTimeout(pull, 2000); // em không bấm thì cá tự lên
      drawAsk();
      document.querySelector<HTMLElement>("[data-pull]")?.focus({ preventScroll: true });
      return;
    }
    drawAsk();
    if (m.acts) setTimeout(() => { if (tick?.game === "isle" && Isle.canWork(tick) && result?.ok !== false) tab("shopping"); }, 750); // ra đảo dùng lượt vừa có
    else if (m.ok) bump();
    else { clearTimeout(nextTimer); nextTimer = window.setTimeout(() => net?.send({ t: "next" }), m.wait * 1000); }
    return;
  }
  if (m.t === "map") return loadMap(m);
  if (m.t === "tick" && "me" in m) { tick = m; onTick(); }
}
/** Thứ hiện ở góc phải trên: xu của em, hoặc lương thực của đảo. */
const wealth = (t: StudentTick | FishTick | IsleTick) => (t.game === "isle" ? t.isle.food : t.me.coins);
function loadMap(m: IsleMap) {
  isle ??= new Isle.Island((tool, at) => net?.send({ t: "act", tool, x: at?.[0], y: at?.[1] }));
  isle.load(m);
}
const bump = () => { const c = document.querySelector<HTMLElement>(".coins"); c?.classList.remove("bump"); void c?.offsetWidth; c?.classList.add("bump"); };
function pull() {
  if (haul?.stage !== "bite" || !result?.fish) return;
  clearTimeout(nextTimer);
  haul.stage = "show";
  const { fish } = result, legend = FISH[fish].rarity === "legend";
  sfx(legend ? "legend" : "splash");
  document.querySelector(".mini-lake")?.append(Object.assign(document.createElement("img"), { src: dataUrl(fishSVG(fish)), alt: "", className: "leap", onanimationend: (e: Event) => (e.target as HTMLElement).remove() }));
  drawAsk(); drawHud(); bump();
  nextTimer = window.setTimeout(nextUp, legend ? 2600 : 1500);
}
function nextUp() {
  if (haul?.stage !== "show") return;
  clearTimeout(nextTimer);
  const { next } = haul;
  haul = null;
  if (next) ask(next); else { q = result = null; drawAsk(); }
}
function ask(m: Msg<"q">) { q = m; result = null; picked = -1; drawAsk(); $(".pane.asking")?.scrollTo(0, 0); }

function onTick() {
  const t = tick!;
  game = t.game;
  if (t.phase === "ended") return showOver();
  if (t.phase === "lobby") return showLobby();
  if (view !== "play") showPlay();
  if (t.game === "fish") return onFishTick(t);
  if (t.game === "isle") return onIsleTick(t);
  for (const e of t.ev) {
    if (e.team === t.car.id || e.to === t.car.id || e.team === undefined) {
      news = e.text; newsUntil = Date.now() + 4000;
      if (e.k === "boom" || e.k === "mud" || e.k === "block" || e.k === "storm" || e.k === "fork" || e.k === "start" || e.k === "engine") sfx(e.k);
      if ((e.k === "boom" || e.k === "mud") && e.to === t.car.id) navigator.vibrate?.(200);
    }
  }
  if (!t.fork) myVote = -1;
  race!.update({ ...t, cars: [t.car] });
  drawHud();
  $(".spd").textContent = `${t.car.speed} km/h`;
  $(".pos").textContent = t.mode === "team" ? `${t.car.name}: thứ ${t.car.rank}/${t.rivals.length + 1}` : `Thứ ${t.car.rank}/${t.me.of}`;
  drawNews();
  drawAsk();
  drawShop();
}
function drawNews() {
  $(".news").hidden = Date.now() > newsUntil;
  $(".news").textContent = news;
}
function drawHud() {
  const t = tick!, coins = haul?.stage === "bite" ? haul.coins : wealth(t), food = t.game === "isle"; // chưa kéo lên thì chưa biết được mấy xu
  paint($(".hud"), `<span>Hạng <b>${t.me.rank}</b>/${t.me.of}</span><span class="time num" role="timer">${t.paused ? "Tạm dừng" : clock(t.left)}</span><span class="coins num" aria-label="${coins} ${food ? "lương thực" : "xu"}">${food ? FOOD_ICON : ICONS.coin}${vn(coins)}</span>`);
}
let wasTangled = false;
function onFishTick(t: FishTick) {
  for (const e of t.ev) {
    if (e.k === "tangle" && e.team !== t.team?.id && e.to !== t.team?.id) continue;
    news = e.text; newsUntil = Date.now() + 4000;
    if (e.k === "start") sfx("start");
  }
  if (t.me.tangled > 0 && !wasTangled) { sfx("tangle"); navigator.vibrate?.(200); }
  wasTangled = t.me.tangled > 0;
  drawHud();
  paint($(".strip .view"), Fish.strip(t, name));
  $(".spd").textContent = Fish.gear(t);
  $(".pos").hidden = !t.team;
  $(".pos").textContent = Fish.place(t);
  drawNews();
  drawAsk();
  drawShop();
}

function onIsleTick(t: IsleTick) {
  for (const e of t.ev) {
    if (e.team !== undefined && e.team !== t.isle.id) continue;
    news = e.text; newsUntil = Date.now() + 5000;
    sfx(e.k);
    if (e.k === "gale" || e.k === "hungry") navigator.vibrate?.(200);
  }
  isle?.sea.update(t);
  drawHud();
  $(".spd").textContent = Isle.seasonLine(t);
  $(".pos").textContent = t.mode === "team" ? `${t.isle.name}: thứ ${t.isle.rank}/${t.isle.of}` : `Hạng ${t.me.rank}/${t.me.of}`;
  drawNews();
  drawAsk();
  isle?.draw(t);
  const badge = $(".can");
  badge.hidden = !t.me.acts; badge.textContent = String(t.me.acts);
  if (worked) { // hết lượt thì quay về câu hỏi
    worked = false;
    if (!Isle.canWork(t)) setTimeout(() => { if (view === "play") tab("asking"); }, 900);
  }
}

function showLobby() {
  view = "lobby";
  app.className = "scene join";
  const t = tick!;
  const team = t.mode === "team" ? (t.game === "fish" ? { name: t.team!.name, color: t.me.color } : t.game === "isle" ? t.isle : t.car) : null;
  paint(app, `<div class="lobby-car${t.game === "isle" ? " keep" : ""}">${t.game === "fish" ? Fish.boatImg(t.me.color, name, 0, "happy") : t.game === "isle" ? citadelSVG(t.isle.color, 1) : tankSVG({ color: t.car.color, engine: 0, treads: 0 })}</div>
  <section class="plate over"><h2>Chào ${esc(name)}!</h2>${team ? `<p class="team-tag" style="--c:${team.color}">Em thuộc ${esc(team.name)}</p>` : ""}${t.game === "fish" ? Fish.lobbyNote : t.game === "isle" ? Isle.lobbyNote : ""}
  <div class="mycode"><span>Mã của em</span><b>${code}</b><span>Nhớ mã này. Lỡ bị thoát, em gõ mã để vào lại.</span></div>
  <p class="muted">Chờ thầy cô bấm bắt đầu nhé.</p></section>`);
}

// ---- Đang chơi ----
function showPlay() {
  view = "play";
  app.className = "play";
  delete app.dataset.html;
  delete app.dataset.tab;
  const second = tick!.game === "isle" ? "Hòn đảo" : "Cửa hàng";
  app.innerHTML = `<header class="hud"></header>
  <div class="strip">${tick!.game === "fish" ? `<div class="view"></div>` : `<canvas aria-hidden="true"></canvas>`}<span class="tag spd num"></span><span class="tag pos"></span><p class="news" role="status" hidden></p></div>
  <div class="stage two"><section class="pane asking" aria-label="Câu hỏi"></section><section class="pane shopping" aria-label="${second}" hidden>${tick!.game === "isle" ? Isle.paneHTML : ""}</section></div>
  <nav class="tabs" role="tablist"><button role="tab" aria-selected="true" data-tab="asking">Câu hỏi</button><button role="tab" aria-selected="false" data-tab="shopping">${second}<span class="can" hidden></span></button></nav>`;
  race?.destroy();
  race = tick!.game === "race" ? new Race($<HTMLCanvasElement>("canvas"), { onlyCar: tick!.car.id }) : null;
  if (tick!.game === "isle") isle?.mount(tick!.isle.id);
  for (const b of app.querySelectorAll<HTMLElement>("[data-tab]")) b.onclick = () => tab(b.dataset.tab!);
}
function tab(to: string) {
  app.dataset.tab = to;
  for (const b of app.querySelectorAll<HTMLElement>("[data-tab]")) b.setAttribute("aria-selected", String(b.dataset.tab === to));
  for (const p of app.querySelectorAll<HTMLElement>(".pane")) p.hidden = !p.classList.contains(to);
}

function drawAsk() {
  const box = document.querySelector<HTMLElement>(".pane.asking");
  if (!box || !tick) return;
  const t = tick;
  if (t.paused) return paint(box, `<div class="ask"><div class="verdict"><b>Thầy cô đang tạm dừng trận</b><span>Em nhìn lên bảng nhé.</span></div></div>`);
  if (haul && result) return paint(box, Fish.haulHTML(haul.stage, result));
  if (t.game === "race" && t.fork && !t.fork.resolved) {
    paint(box, `<div class="fork"><h2>Ngã rẽ bí ẩn! Đội em chọn đường nào?</h2><p>Còn ${t.fork.left} giây để bỏ phiếu.</p>${t.fork.opts.map((o, i) => `<button class="btn" data-vote="${i}" aria-pressed="${myVote === i}"><b>${esc(o.name)}</b><span>${esc(o.hint)}</span></button>`).join("")}</div>`);
    return;
  }
  const tangled = t.game === "fish" && t.me.tangled > 0;
  const storm = t.game === "isle" ? Isle.note(t) : t.game === "fish" ? (tangled ? `<p class="storm-note" role="status">Dây câu bị rối, em gỡ xong sau ${t.me.tangled} giây. Em đọc trước câu hỏi nhé.</p>` : "") : t.storm === null ? "" : t.car.stormShield
    ? `<p class="storm-note">Lá chắn đang bật, bão không làm chậm xe.</p>`
    : `<p class="storm-note">${t.car.inStorm ? "Xe đang trong bão!" : "Bão đang đuổi tới!"} Cả đội đúng liên tiếp ${t.car.need} câu để bật lá chắn<span class="dots" aria-label="đã đúng ${t.car.streak}">${Array.from({ length: t.car.need }, (_, i) => `<i class="${i < t.car.streak ? "on" : ""}"></i>`).join("")}</span></p>`;
  if (!q) return paint(box, `${storm}<div class="ask"><div class="verdict"><b>Đang lấy câu hỏi…</b></div></div>`);
  const r = result && result.n === q.n ? result : null;
  const opts = q.opts.map((o, i) => {
    const cls = !r ? (picked === i ? "" : picked >= 0 ? "dim" : "") : i === r.correct ? "right" : i === picked ? "wrong" : "dim";
    return `<button class="opt ${cls}" style="--c:${COLORS[i]}" data-pick="${i}" ${picked >= 0 || (tangled && !r) ? "disabled" : ""}><i>${"ABCDEF"[i]}</i><span>${esc(o)}</span></button>`;
  }).join("");
  const verdict = !r ? "" : r.ok ? `<div class="verdict good" role="status"><b>Đúng rồi! ${r.acts ? `Em có ${r.acts} lượt` : `+${r.gain} xu`}</b></div>`
    : `<div class="verdict" role="status"><b>Chưa đúng. Đáp án là ${"ABCDEF"[r.correct]}: ${esc(q.opts[r.correct])}</b>${r.explain ? `<span>${esc(r.explain)}</span>` : ""}<div class="bar wait" style="--s:${r.wait}s"><i></i></div><span class="muted">Câu tiếp theo sau ${r.wait} giây</span></div>`;
  paint(box, `${storm}<div class="ask"><p class="text">${esc(q.text)}</p>${r && !r.ok ? verdict : ""}<div class="opts">${opts}</div>${r?.ok ? verdict : ""}</div>`);
}

function status(id: ItemId): { ok: boolean; text: string } {
  const t = tick as StudentTick, c = t.car, it = ITEMS[id];
  if (id === "engine" || id === "treads") {
    if (it.max && c[id] >= it.max) return { ok: false, text: "Đã tối đa" };
    return t.me.coins > 0 ? { ok: true, text: t.mode === "team" ? "Bấm để góp xu" : "Bấm để nạp xu" } : { ok: false, text: "Chưa có xu" };
  }
  if (id === "shield" && c.shield) return { ok: false, text: "Đang có khiên" };
  if (id === "repair" && !c.slow) return { ok: false, text: "Xe đang tốt" };
  if (c.ready[id]) return { ok: false, text: `Hồi sau ${c.ready[id]} giây` };
  if (id === "mud" && !t.rivals.length) return { ok: false, text: "Không có xe khác" };
  if (id === "mine" && c.route) return { ok: false, text: "Đang trong ngã rẽ" };
  if (id === "mine" && c.last) return { ok: false, text: "Không có xe phía sau" };
  if (t.me.coins < it.price) return { ok: false, text: `Còn thiếu ${it.price - t.me.coins} xu` };
  return { ok: true, text: "Mua được" };
}
function drawShop() {
  const box = document.querySelector<HTMLElement>(".pane.shopping");
  if (!box || !tick || tick.game === "isle") return;
  const can = tick.game === "fish" ? Fish.items(tick).filter((i) => Fish.status(tick as FishTick, i).ok).length
    : (Object.keys(ITEMS) as ItemId[]).filter((i) => i !== "engine" && i !== "treads" && status(i).ok).length;
  const badge = $(".can");
  badge.hidden = !can; badge.textContent = String(can);
  if (tick.game === "fish") return paint(box, Fish.shopHTML(tick));
  const t = tick, c = t.car;
  const card = (id: ItemId) => {
    const it = ITEMS[id], s = status(id), up = id === "engine" || id === "treads";
    const full = up ? c.prices[id] : it.price;
    return `<button class="item" data-buy="${id}" aria-disabled="${!s.ok || t.paused}"><span class="top">${ICONS[id]}<span class="price">${ICONS.coin}${up ? (it.max && c[id] >= it.max ? "" : `${c.fund[id]}/${full}`) : full}</span></span><b>${it.name}${up ? ` cấp ${c[id]}` : ""}</b><span>${it.desc}</span>${up ? `<span class="bar" style="--p:${c.fund[id] / full}"><i></i></span>` : ""}<span class="state">${s.text}</span></button>`;
  };
  paint(box, `<div class="shop">${c.last ? `<p class="storm-note">Xe em đang ở cuối: tên lửa, bùn và mìn mạnh hơn 30%.</p>` : ""}<h2>${t.mode === "team" ? "Cả đội cùng góp" : "Nâng cấp xe"}</h2><div class="grid">${card("engine")}${card("treads")}</div><h2>Dùng ngay</h2><div class="grid">${(["rocket", "mud", "mine", "shield", "repair"] as ItemId[]).map(card).join("")}</div></div>`);
}

function chooseTarget() {
  const t = tick!, fish = t.game === "fish";
  if (t.game === "isle") return;
  const d = document.createElement("dialog");
  d.innerHTML = `<h2>${fish ? "Làm rối dây của đội nào?" : "Bắn bùn vào xe nào?"}</h2><div class="targets">${fish ? t.foes.map((f) => `<button class="btn" data-id="${f.id}"><span class="team-tag" style="--c:${f.color}">${f.rank}. ${esc(f.name)}</span><small>${vn(f.score)} xu mỗi bạn</small></button>`).join("") : t.rivals.map((r) => {
    const why = r.route !== t.car.route ? "đi ngả khác" : r.immune ? "đang miễn đòn" : r.shield ? "có khiên" : "";
    return `<button class="btn" data-id="${r.id}" ${why && why !== "có khiên" ? "disabled" : ""}><span class="team-tag" style="--c:${r.color}">${r.rank}. ${esc(r.name)}</span>${why ? `<small>(${why})</small>` : ""}</button>`;
  }).join("")}<button class="link" data-id="">Thôi</button></div>`;
  d.onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-id]");
    if (b?.dataset.id) net?.send({ t: "buy", item: fish ? "tangle" : "mud", target: Number(b.dataset.id) });
    if (b || e.target === d) d.close();
  };
  d.onclose = () => d.remove();
  document.body.append(d);
  d.showModal();
}

function pick(i: number) {
  if (!q || haul || picked >= 0 || i >= q.opts.length || !tick || tick.paused) return;
  if (tick.game === "fish" ? tick.me.tangled > 0 : tick.game === "race" && tick.fork && !tick.fork.resolved) return;
  picked = i;
  net?.send({ t: "answer", n: q.n, choice: i });
  drawAsk();
}
app.addEventListener("click", (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>("[data-pick],[data-buy],[data-vote],[data-again],[data-pull],[data-skip],[data-job],[data-tool],[data-auto],[data-go]");
  if (!el) return;
  const { pick: p, buy, vote } = el.dataset;
  if (el.dataset.pull !== undefined) pull();
  else if (el.dataset.skip !== undefined) nextUp();
  else if (el.dataset.job) net?.send({ t: "job", job: el.dataset.job as Job });
  else if (el.dataset.tool) isle?.choose(el.dataset.tool);
  else if (el.dataset.auto !== undefined) isle?.go();
  else if (el.dataset.go) tab(el.dataset.go);
  else if (p !== undefined) pick(Number(p));
  else if (vote !== undefined) { myVote = Number(vote); net?.send({ t: "vote", choice: myVote }); drawAsk(); }
  else if (buy) {
    if (!tick || tick.paused || tick.game === "isle") return;
    const s = tick.game === "fish" ? Fish.status(tick, buy as FishItem) : status(buy as ItemId);
    if (!s.ok) toast(s.text);
    else if (buy === "mud" || buy === "tangle") chooseTarget();
    else net?.send({ t: "buy", item: buy });
  } else { pin = ""; code = ""; game = "all"; showJoin(); }
});
addEventListener("keydown", (e) => {
  if (view !== "play" || e.repeat || document.querySelector("dialog[open]")) return;
  const i = "123456".indexOf(e.key) >= 0 ? "123456".indexOf(e.key) : "abcdef".indexOf(e.key.toLowerCase());
  if (i >= 0 && !e.ctrlKey && !e.metaKey && !e.altKey) pick(i);
});

function showOver() {
  if (view === "over") return;
  view = "over";
  race?.destroy(); race = null; isle?.destroy();
  document.querySelector("dialog[open]")?.remove();
  clearTimeout(nextTimer); haul = null;
  sfx("end");
  const t = tick!, n = t.me.ok + t.me.bad;
  app.className = "scene join";
  keep(pin, null);
  if (t.game === "fish") return paint(app, Fish.overHTML(t, name));
  if (t.game === "isle") return paint(app, Isle.overHTML(t));
  paint(app, `<div class="lobby-car">${tankSVG({ color: t.car.color, engine: t.car.engine, treads: t.car.treads })}</div>
  <section class="plate over"><h2>${t.car.rank === 1 ? "Chiến thắng!" : "Hết trận rồi!"}</h2>
  ${t.mode === "team" ? `<p>${esc(t.car.name)} về thứ <b>${t.car.rank}</b>, đi được ${vn(t.car.dist)} km.</p>` : `<p>Em đi được ${vn(t.car.dist)} km.</p>`}
  <div><p>Hạng của em</p><p class="rank">${t.me.rank}</p><p class="muted">trên ${t.me.of} bạn</p></div>
  <div class="stats"><div><b>${t.me.ok}</b>câu đúng</div><div><b>${n ? Math.round((t.me.ok / n) * 100) : 0}%</b>tỉ lệ đúng</div><div><b>${vn(t.me.earned)}</b>xu kiếm được</div></div>
  <button class="btn" data-again>Vào phòng khác</button></section>`);
}

// Quét lại mã QR hoặc tải lại trang: có mã cũ thì vào thẳng.
code = pin.length === 6 ? remember(pin) : "";
if (code) {
  showLoading();
  connect();
} else {
  showJoin();
  // Quét QR thì đã có mã phòng: hỏi trước phòng chơi trò gì để hiện đúng tên trò.
  if (pin.length === 6) fetch(`/api/rooms/${pin}`).then(async (r) => {
    if (!r.ok || view !== "join") return;
    game = ((await r.json()) as { game: Game }).game;
    if (document.querySelector("form")) document.querySelector(".logo")!.outerHTML = logo("h1", game);
  }).catch(() => { /* mạng yếu thì cứ để tên chung */ });
}
function showLoading() { app.className = "scene join"; app.innerHTML = `${logo()}<p class="plate">Đang vào lại phòng ${esc(pin)}…</p>`; }
