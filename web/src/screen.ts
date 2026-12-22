import type { FishScreenTick, IsleScreenTick, ScreenTick, ServerMsg } from "../../src/protocol";
import { renderSVG } from "uqr";
import { podiumSVG, tankSVG } from "./art";
import { fishSVG } from "./brand/lake";
import { personSVG } from "./brand/people";
import { looks } from "./fish-student";
import { boards, finalHTML, rollHTML, World } from "./isle-screen";
import { Lake } from "./lake-screen";
import { Net } from "./net";
import { Race } from "./race";
import { sfx, soundOn, toggleSound } from "./sound";
import { $, clock, esc, logo, paint, UI, vn } from "./ui";

const app = $("#app");
const pin = new URLSearchParams(location.search).get("pin")?.replace(/\D/g, "") ?? "";
let race: Race | null = null;
let lake: Lake | null = null;
let world: World | null = null;
let phase = "";
let feed: { text: string; until: number }[] = [];
let banner: { html: string; cls: string; until: number } | null = null;

const say = (text: string) => { app.className = "scene join"; app.innerHTML = `${logo()}<p class="plate">${esc(text)}</p>`; };
if (pin.length === 6) {
  say("Đang nối vào phòng…");
  new Net(pin, () => ({ t: "hello", role: "screen" }), on, (online) => {
    document.querySelector(".offline")?.remove();
    if (!online) document.body.insertAdjacentHTML("beforeend", `<p class="offline" role="alert">Mất mạng, đang nối lại…</p>`);
  });
  document.body.insertAdjacentHTML("beforeend", `<button class="btn small corner" aria-label="Bật hoặc tắt tiếng"></button>`);
  const b = $(".corner");
  const icon = () => { b.innerHTML = soundOn() ? UI.sound : UI.mute; };
  b.onclick = () => { toggleSound(); icon(); };
  icon();
} else say("Hãy mở màn hình chiếu từ trang giáo viên.");

function on(m: ServerMsg) {
  if (m.t === "bye") { race?.destroy(); world?.destroy(); say(m.text); }
  if (m.t === "map") (world ??= new World()).load(m);
  if (m.t !== "tick" || !("top" in m)) return;
  if (m.phase === "lobby") lobby(m);
  else if (m.game === "fish") { if (m.phase === "running") fishing(m); else endedFish(m); }
  else if (m.game === "isle") { if (m.phase === "running") settling(m); else endedIsle(m); }
  else if (m.phase === "running") running(m);
  else ended(m);
  phase = m.phase;
}

function lobby(m: ScreenTick | FishScreenTick | IsleScreenTick) {
  if (phase !== "lobby") {
    app.className = "";
    app.innerHTML = `<div class="wall">${logo("h1", m.game)}<div class="qr">${renderSVG(`${location.origin}/?pin=${pin}`, { border: 1 })}</div><div class="how"><p>Quét mã QR, hoặc vào</p><p class="url">${esc(location.host)}</p><p>rồi gõ mã phòng</p><p class="pin">${pin}</p></div><h2></h2><ul class="names"></ul></div>`;
  }
  $("h2").textContent = m.count ? `${m.count} bạn đã vào` : "Chờ các bạn vào phòng";
  $(".names").classList.toggle("many", m.count > 28);
  const ul = $(".names"), have = new Map([...ul.children].map((li) => [li.textContent!, li]));
  for (const n of m.names) if (!have.delete(n)) ul.append(Object.assign(document.createElement("li"), { textContent: n }));
  for (const li of have.values()) li.remove();
}

function running(m: ScreenTick) {
  if (phase !== "running") {
    app.className = "";
    app.innerHTML = `<div class="race"><header class="head"><p class="time num"></p><div class="track"></div><p class="pin"><small>Mã phòng</small>${pin}</p></header><div class="arena"><canvas></canvas><ul class="feed"></ul><aside class="best"></aside><div class="slot"></div></div></div>`;
    race?.destroy();
    race = new Race($<HTMLCanvasElement>("canvas"), { labels: true });
  }
  const now = Date.now();
  for (const e of m.ev) {
    sfx(e.k);
    if (e.k === "fork") banner = { html: `Ngã rẽ bí ẩn!<small>${m.fork ? m.fork.opts.map((o) => esc(o.name)).join(" hay ") : ""}? Bỏ phiếu trên máy của em</small>`, cls: "", until: now + 11000 };
    else if (e.k === "storm") banner = { html: "Bão phóng xạ!<small>Trả lời đúng liên tiếp để bật lá chắn</small>", cls: "green", until: now + 6000 };
    else if (e.k === "start") banner = { html: "Xuất phát!", cls: "", until: now + 2500 };
    else feed.push({ text: e.text, until: now + 6000 });
  }
  feed = feed.filter((f) => f.until > now).slice(-4);
  race!.update(m);
  $(".time").textContent = clock(m.left);
  paint($(".track"), `<span class="km goal">0 km</span><span class="km">Đích ${vn(m.track)} km</span><div class="rail"><i style="width:${m.storm === null ? 0 : Math.max(0, Math.min(100, (m.storm / m.track) * 100))}%"></i></div>`
    + [...m.cars].sort((a, b) => a.dist - b.dist).map((c) => `<span class="dot" style="--c:${c.color};left:${Math.min(100, (c.dist / m.track) * 100)}%" title="${esc(c.name)}"></span>`).join(""));
  paint($(".feed"), feed.map((f) => `<li>${esc(f.text)}</li>`).join(""));
  paint($(".best"), best(m));
  showBanner(m.paused);
}
function showBanner(paused: boolean) {
  if (paused) paint($(".slot"), `<div class="banner">Tạm dừng<small>Cả lớp nghe thầy cô giảng nhé</small></div>`);
  else paint($(".slot"), banner && banner.until > Date.now() ? `<div class="banner ${banner.cls}">${banner.html}</div>` : "");
}

// ---- Trò Thế giới hậu tận thế ----
function settling(m: IsleScreenTick) {
  if (phase !== "running") {
    app.className = "";
    app.innerHTML = `<div class="race isles"><header class="head"><p class="time num"></p><div class="season"></div><p class="pin"><small>Mã phòng</small>${pin}</p></header><div class="arena"><canvas></canvas><ul class="feed"></ul><aside class="best"></aside><aside class="best low"></aside><div class="slot"></div></div></div>`;
    (world ??= new World()).mount($<HTMLCanvasElement>("canvas"));
  }
  const now = Date.now();
  for (const e of m.ev) {
    sfx(e.k);
    if (e.k === "season") { const [a, b] = e.text.split(": "); banner = { html: `${esc(a)} tới rồi!<small>${esc(b)}</small>`, cls: "", until: now + 4500 }; }
    else if (e.k === "storm") banner = { html: `Bão sắp tới!<small>Ô ven biển có tường che thì không sao</small>`, cls: "green", until: now + 6000 };
    else if (e.k === "start") banner = { html: esc(e.text), cls: "", until: now + 2500 };
    else if (e.k !== "roll") feed.push({ text: e.text, until: now + 6000 });
  }
  feed = feed.filter((f) => f.until > now).slice(-4);
  world!.update(m);
  $(".time").textContent = clock(m.left);
  paint($(".feed"), feed.map((f) => `<li>${esc(f.text)}</li>`).join(""));
  const [high, low] = boards(m);
  paint($(".best"), high);
  $(".best.low").hidden = !low;
  paint($(".best.low"), low);
  if (m.roll && !m.paused) paint($(".slot"), rollHTML(m)); else showBanner(m.paused);
}
function endedIsle(m: IsleScreenTick) {
  if (phase === "ended") return;
  world?.destroy(); world = null;
  if (phase) sfx("end");
  app.className = "";
  app.innerHTML = finalHTML(m);
}

// ---- Trò Câu cá ----
function fishing(m: FishScreenTick) {
  if (phase !== "running") {
    app.className = "";
    app.innerHTML = `<div class="race lake"><header class="head"><p class="time num"></p><p class="goal">${m.mode === "team" ? "Đội nào giàu nhất khi hết giờ thì thắng" : "Ai giàu nhất khi hết giờ thì thắng"}</p><p class="pin"><small>Mã phòng</small>${pin}</p></header><div class="arena"><div class="water"></div><ul class="feed"></ul><aside class="best"></aside><div class="slot"></div></div></div>`;
    lake = new Lake($(".water"));
  }
  const now = Date.now();
  for (const e of m.ev) {
    sfx(e.k);
    if (e.k === "legend") banner = { html: `<span class="prize">${fishSVG(e.fish!)}</span>${esc(e.text)}`, cls: "legend", until: now + 4500 };
    else if (e.k === "start") banner = { html: "Thả câu thôi!", cls: "", until: now + 2500 };
    else feed.push({ text: e.text, until: now + 6000 });
  }
  feed = feed.filter((f) => f.until > now).slice(-4);
  lake!.update(m);
  $(".time").textContent = clock(m.left);
  paint($(".feed"), feed.map((f) => `<li>${esc(f.text)}</li>`).join(""));
  paint($(".best"), rich(m, "h2"));
  showBanner(m.paused);
}
const rich = (m: FishScreenTick, h: "h2" | "h3") => `<${h}>Top 5 giàu nhất</${h}><ol>${m.top.map((p) => `<li data-r="${p.rank}" style="--c:${p.color}"><span class="n">${esc(p.name)}</span><span class="num">${vn(p.score)} xu</span></li>`).join("")}</ol>`;
function endedFish(m: FishScreenTick) {
  if (phase === "ended") return;
  lake = null;
  if (phase) sfx("end");
  const spot = (i: number) => { const b = m.boats[i]; return b ? `<div class="angler p${i + 1}">${personSVG({ ...looks(b.name, "happy"), color: b.color, pose: "cheer" }, false)}<span>${esc(b.name)}<br>${vn(b.score)} xu${m.mode === "team" ? " mỗi bạn" : ""}</span></div>` : ""; };
  app.className = "";
  app.innerHTML = `<div class="scene final"><h2>${esc(m.boats[0]?.name ?? "")} giàu nhất hồ!</h2><div class="podium">${podiumSVG}${spot(0)}${spot(1)}${spot(2)}</div><section class="plate">${rich(m, "h3")}<p class="muted" style="font-size:2.2vh;margin-top:1.5vh">Thứ hạng của từng bạn hiện trên máy của bạn đó.</p></section></div>`;
}
const best = (m: ScreenTick) => `<h2>${m.mode === "team" ? "Top 5 kiếm xu" : "Top 5 đường đua"}</h2><ol>${m.top.map((p) => `<li data-r="${p.rank}" style="--c:${p.color}"><span class="n">${esc(p.name)}</span><span class="num">${vn(p.score)}${m.mode === "team" ? "" : " km"}</span></li>`).join("")}</ol>`;

function ended(m: ScreenTick) {
  if (phase === "ended") return;
  race?.destroy(); race = null;
  if (phase) sfx("end");
  const win = [...m.cars].sort((a, b) => a.rank - b.rank);
  const spot = (i: number) => win[i] ? `<div class="p${i + 1}">${tankSVG({ color: win[i].color, engine: win[i].engine, treads: win[i].treads })}<span>${esc(win[i].name)}<br>${vn(win[i].dist)} km</span></div>` : "";
  app.className = "";
  app.innerHTML = `<div class="scene final"><h2>${esc(win[0]?.name ?? "")} chiến thắng!</h2><div class="podium">${podiumSVG}${spot(0)}${spot(1)}${spot(2)}</div><section class="plate"><h3>${m.mode === "team" ? "Top 5 kiếm nhiều xu nhất" : "Top 5 đường đua"}</h3><ol>${m.top.map((p) => `<li data-r="${p.rank}" style="--c:${p.color}"><span class="n">${esc(p.name)}</span><span class="num">${vn(p.score)}${m.mode === "team" ? "" : " km"}</span></li>`).join("")}</ol><p class="muted" style="font-size:2.2vh;margin-top:1.5vh">Thứ hạng của từng bạn hiện trên máy của bạn đó.</p></section></div>`;
}
