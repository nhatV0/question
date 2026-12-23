import { minutesFor, type Game } from "../../src/config";
import type { Mode, Question } from "../../src/engine";
import type { HostTick, Report, ServerMsg } from "../../src/protocol";
import { renderSVG } from "uqr";
import { readQuestions, saveReport, saveTemplate } from "./excel";
import { Net } from "./net";
import { SAMPLE } from "./sample";
import { $, clock, esc, logo, paint, UI, vn } from "./ui";

type SavedSet = { id: string; name: string; questions: Question[] };
type Room = { pin: string; host: string; set: string; qs: Question[] };
const GAMES: Record<Game, { name: string; note: string; mode: Mode; solo: string }> = {
  race: { name: "Đường đua tử thần", note: "xe tăng đua qua sa mạc", mode: "team", solo: "mỗi em một xe" },
  fish: { name: "Câu cá", note: "câu cá bán lấy xu", mode: "solo", solo: "mỗi em một thuyền" },
  isle: { name: "Thế giới hậu tận thế", note: "xây đảo giữa biển qua bốn mùa", mode: "team", solo: "mỗi em một đảo" },
};
const app = $("#app");
const load = <T>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) ?? "") as T; } catch { return d; } };
const store = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v));

let sets = load<SavedSet[]>("bo-cau-hoi", []);
let room = load<Room | null>("phong", null);
let chosen = "mau", game: Game = "race", mode: Mode = "team", minutes = 10;
let errors: string[] = [], notice = "";
let quitting = false; // chính máy này vừa bấm dừng, khỏi báo lại
let saved = false; // đã tải báo cáo của trận vừa xong
let net: Net | null = null, last: HostTick | null = null;
const SAMPLE_SET: SavedSet = { id: "mau", name: "Bộ mẫu kiến thức chung", questions: SAMPLE };
const all = () => [SAMPLE_SET, ...sets];

const shell = (body: string) => `<header class="top">${logo("div")}<span style="color:#fff;font-weight:600">Trang giáo viên</span></header><div class="wrap">${body}</div>`;

// ---- Chuẩn bị ----
function showSetup() {
  net?.close(); net = null; last = null; saved = false;
  document.querySelector(".offline")?.remove();
  delete app.dataset.html;
  const cur = all().find((s) => s.id === chosen) ?? SAMPLE_SET;
  const radio = (n: string, v: string | number, on: boolean, label: string, small = "") => `<label class="chip"><input type="radio" name="${n}" value="${v}" ${on ? "checked" : ""}><span>${label}${small ? `<small>${small}</small>` : ""}</span></label>`;
  app.innerHTML = shell(`<form class="setup">
    ${notice ? `<p class="error" role="alert">${esc(notice)}</p>` : ""}
    <section class="plate"><h2>1. Bộ câu hỏi</h2>
      <ul class="setlist">${all().map((s) => `<li>${radio("set", s.id, s.id === cur.id, esc(s.name), `${s.questions.length} câu`)}${s.id === "mau" ? "" : `<button type="button" class="btn small" data-del="${s.id}" aria-label="Xóa ${esc(s.name)}">${UI.remove}</button>`}</li>`).join("")}</ul>
      <div class="actions"><label class="btn">${UI.upload}Tải file Excel lên<input type="file" accept=".xlsx" hidden></label><button type="button" class="btn" data-tpl>${UI.download}Lấy file mẫu</button></div>
      ${errors.length ? `<div class="error errors" role="alert"><b>${errors.length} dòng chưa đọc được</b>${errors.map((e) => `<p>${esc(e)}</p>`).join("")}</div>` : ""}
      <details><summary>Xem ${cur.questions.length} câu trong “${esc(cur.name)}”</summary><ol class="preview">${cur.questions.map((q, i) => `<li><b>${i + 1}. ${esc(q.text)}</b><br><span class="a">${esc(q.options[q.correct])}</span> <span class="muted">· ${q.options.filter((_, k) => k !== q.correct).map(esc).join(" · ")}</span>${q.explain ? `<br><span class="muted">${esc(q.explain)}</span>` : ""}</li>`).join("")}</ol></details>
      <p class="muted">Bộ câu hỏi lưu trong trình duyệt của máy này. Sang máy khác thì tải file Excel lên lại.</p></section>
    <section class="plate"><h2>2. Trò chơi</h2><div class="chips">${(Object.keys(GAMES) as Game[]).map((g) => radio("game", g, g === game, GAMES[g].name, GAMES[g].note)).join("")}</div></section>
    <section class="plate"><h2>3. Chế độ</h2><div class="chips">${radio("mode", "team", mode === "team", "Theo đội", "4 đội, máy tự chia đều")}${radio("mode", "solo", mode === "solo", "Cá nhân", GAMES[game].solo)}</div></section>
    <section class="plate"><h2>4. Thời gian trận</h2><div class="chips">${minutesFor(game).map((m) => radio("minutes", m, m === minutes, `${m} phút`)).join("")}</div>${game === "isle" ? `<p class="muted">Trò này cần thời gian xây đảo và gặp đủ vài mùa nên trận ngắn nhất là 15 phút.</p>` : ""}</section>
    <button class="btn main big">Mở phòng</button></form>`);
  notice = "";
  const form = $<HTMLFormElement>("form");
  form.onchange = (e) => {
    const el = e.target as HTMLInputElement;
    if (el.name === "set") { chosen = el.value; errors = []; showSetup(); $<HTMLInputElement>(`input[value="${chosen}"]`).focus(); }
    if (el.name === "game") { game = el.value as Game; mode = GAMES[game].mode; minutes = Math.max(minutes, minutesFor(game)[0]); showSetup(); $<HTMLInputElement>(`input[value="${game}"]`).focus(); }
    if (el.name === "mode") mode = el.value as Mode;
    if (el.name === "minutes") minutes = Number(el.value);
    if (el.type === "file" && el.files?.[0]) void upload(el.files[0]);
  };
  $("[data-tpl]").onclick = () => void saveTemplate(SAMPLE);
  for (const b of app.querySelectorAll<HTMLElement>("[data-del]")) b.onclick = async () => {
    const s = sets.find((x) => x.id === b.dataset.del)!;
    if (!(await confirmBox(`Xóa bộ “${s.name}”?`, "Bộ này chỉ lưu trên máy này nên xóa rồi thì phải tải file lên lại.", "Xóa bộ câu hỏi"))) return;
    sets = sets.filter((x) => x !== s); store("bo-cau-hoi", sets); showSetup();
  };
  form.onsubmit = (e) => { e.preventDefault(); void openRoom(cur); };
}

async function upload(f: File) {
  try {
    const r = await readQuestions(f);
    errors = r.errors;
    if (r.questions.length) {
      const s: SavedSet = { id: crypto.randomUUID(), name: f.name.replace(/\.xlsx$/i, ""), questions: r.questions };
      sets = [s, ...sets.filter((x) => x.name !== s.name)];
      chosen = s.id;
      try { store("bo-cau-hoi", sets); } catch { notice = "Trình duyệt hết chỗ lưu. Bộ này dùng được ngay nhưng sẽ mất khi đóng trang."; }
    }
  } catch { errors = ["Không đọc được file. Bạn lưu lại dưới dạng .xlsx rồi thử lại nhé."]; }
  showSetup();
}

async function openRoom(s: SavedSet) {
  $<HTMLButtonElement>("form .main").disabled = true;
  try {
    const r = await fetch("/api/rooms", { method: "POST", body: JSON.stringify({ questions: s.questions, game, mode, minutes }) });
    const b = (await r.json()) as { pin: string; host: string; error?: string };
    if (!r.ok) { notice = b.error ?? "Chưa mở được phòng."; return showSetup(); }
    room = { pin: b.pin, host: b.host, set: s.name, qs: s.questions };
    try { store("phong", room); } catch { /* vẫn điều khiển được, chỉ không tải lại trang được */ }
    enter();
  } catch { notice = "Không nối được máy chủ. Bạn kiểm tra mạng rồi thử lại nhé."; showSetup(); }
}

// ---- Điều khiển ----
function enter() {
  delete app.dataset.html;
  app.innerHTML = shell(`<section class="panel plate"><p>Đang nối vào phòng ${room!.pin}…</p><div class="actions"><button class="btn" data-quit>Bỏ phòng này, mở phòng mới</button></div></section>`);
  net = new Net(room!.pin, () => ({ t: "hello", role: "host", token: room!.host }), on, (online) => {
    document.querySelector(".offline")?.remove();
    if (!online) document.body.insertAdjacentHTML("afterbegin", `<p class="offline" role="alert">Mất mạng, đang nối lại… Trận vẫn chạy trên máy chủ.</p>`);
  });
}
function on(m: ServerMsg) {
  if (m.t === "bye") { document.querySelector("dialog")?.close(); forget(); notice = quitting ? "" : m.text; showSetup(); }
  else if (m.t === "toast") void confirmBox("Chưa bắt đầu được", m.text, "");
  else if (m.t === "tick" && "players" in m) { last = m; draw(m); }
}
const forget = () => { room = null; localStorage.removeItem("phong"); };
const link = () => `${location.origin}/?pin=${room!.pin}`;

function draw(t: HostTick) {
  const team = t.mode === "team", fish = t.game === "fish", isle = t.game === "isle";
  const score = (v: number) => (fish ? `${vn(v)} xu` : isle ? `${vn(v)} điểm` : `${vn(v)} km`);
  const kid = (p: HostTick["players"][number]) => `<li style="--c:${p.color}"><span class="n" title="${esc(p.name)}">${esc(p.name)}</span><code title="Mã vào lại">${p.id}</code><button data-kick="${p.id}" aria-label="Mời ${esc(p.name)} ra khỏi phòng">${UI.remove}</button></li>`;
  const away = t.players.filter((p) => !p.online);
  const screenBtn = `<a class="btn" href="/chieu?pin=${t.pin}" target="chieu">${UI.screen}Mở màn hình chiếu</a>`;
  const awayBox = away.length && t.phase !== "ended" ? `<section class="panel"><h2>${away.length} em đang rớt mạng</h2><p class="muted">Đọc mã cho em gõ lại. Đừng chiếu trang này lên bảng.</p><ul class="kids away">${away.map(kid).join("")}</ul></section>` : "";
  const hard = `<section class="panel"><h2>Câu cả lớp sai nhiều</h2>${t.hard.length ? `<ul class="hard">${t.hard.map((h) => `<li><b>${Math.round((h.ok / h.total) * 100)}%</b><span>${esc(room!.qs[h.qi]?.text ?? `Câu ${h.qi + 1}`)}<br><span class="muted">${h.ok}/${h.total} lượt đúng · Đáp án: ${esc(room!.qs[h.qi]?.options[room!.qs[h.qi].correct] ?? "")}</span></span></li>`).join("")}</ul><p class="muted">Bấm Tạm dừng nếu muốn giảng ngay.</p>` : `<p class="muted">Chưa đủ lượt trả lời để thống kê.</p>`}</section>`;
  const cars = `<section class="panel"><h2>${team ? "Các đội" : fish ? "5 em giàu nhất" : isle ? "5 đảo dẫn đầu" : "5 xe dẫn đầu"}</h2>${fish && team ? `<p class="muted">Tính xu trung bình mỗi bạn.</p>` : ""}<table>${t.standings.map((c) => `<tr><td class="num">${c.rank}</td><td><span class="team-tag" style="--c:${c.color}">${esc(c.name)}</span></td><td class="num">${score(c.score)}</td></tr>`).join("")}</table></section>`;
  const table = `<section class="panel"><h2>${t.players.length} học sinh</h2><div class="scroll"><table><thead><tr><th>Hạng</th><th>Tên</th>${team ? "<th>Đội</th>" : ""}<th>Đúng</th><th>Sai</th><th>${fish ? "Xu đang có" : isle ? "Việc đã làm" : "Xu kiếm"}</th></tr></thead><tbody class="num">${t.players.map((p) => `<tr><td>${p.rank}</td><td>${esc(p.name)}</td>${team ? `<td><span class="team-tag" style="--c:${p.color}">${esc(p.team)}</span></td>` : ""}<td>${p.ok}</td><td>${p.bad}</td><td>${fish ? p.coins : p.earned}</td></tr>`).join("")}</tbody></table></div></section>`;

  if (t.phase === "lobby") paint(app, shell(`<section class="plate pinbox"><div class="qr">${renderSVG(link())}</div><div><p>Mã phòng</p><p class="pin">${t.pin}</p><p class="muted">${esc(room!.set)} · ${GAMES[t.game].name} · ${team ? "theo đội" : "cá nhân"} · ${t.minutes} phút</p></div><div class="actions">${screenBtn}<button class="btn" data-copy>${UI.copy}Chép đường link</button></div></section>
    <section class="panel"><h2>${t.players.length} em trong phòng</h2>${t.players.length ? `<p class="muted">Số bên cạnh tên là mã vào lại của từng em. Đừng chiếu trang này lên bảng, hãy chiếu màn hình chiếu.</p><ul class="kids">${t.players.map(kid).join("")}</ul>` : `<p>Mở màn hình chiếu để cả lớp quét mã QR hoặc gõ mã phòng.</p>`}</section>
    <div class="actions"><button class="btn main" data-do="start" ${t.players.length ? "" : "disabled"}>${UI.play}Bắt đầu trận</button><button class="btn" data-quit>Hủy phòng</button></div>`));
  else if (t.phase === "running") paint(app, shell(`<section class="plate pinbox"><div><p>${t.paused ? "Đang tạm dừng" : "Còn lại"}</p><p class="bigtime num">${clock(t.left)}</p></div><div class="actions">${t.paused ? `<button class="btn main" data-do="resume">${UI.play}Chơi tiếp</button>` : `<button class="btn main" data-do="pause">${UI.pause}Tạm dừng</button>`}<button class="btn warn" data-do="end">${UI.stop}Kết thúc sớm</button><button class="btn" data-quit>Dừng, mở game mới</button>${screenBtn}</div><p class="muted">Mã phòng ${t.pin}. Em vào trễ vẫn vào được.</p></section>
    <div class="host"><div class="setup">${awayBox}${hard}${table}</div>${cars}</div>`));
  else paint(app, shell(`<section class="plate pinbox"><div><h2>Trận đã kết thúc</h2><p>${esc(t.standings[0]?.name ?? "")} về nhất với ${score(t.standings[0]?.score ?? 0)}${fish && team ? " mỗi bạn" : ""}.</p></div><div class="actions"><button class="btn main" data-report>${UI.download}Tải báo cáo Excel</button><button class="btn" data-quit>Mở trận mới</button></div><p class="muted">Tên và kết quả của học sinh tự xóa khỏi máy chủ sau 6 giờ, bạn nhớ tải báo cáo trước đó.</p></section>
    <div class="host"><div class="setup">${hard}${table}</div>${cars}</div>`));
}

app.addEventListener("click", async (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>("[data-do],[data-kick],[data-copy],[data-report],[data-quit]");
  if (!b || !room) return;
  const d = b.dataset;
  if (d.do === "end") { if (await confirmBox("Kết thúc trận ngay?", "Đội hoặc bạn đang dẫn đầu sẽ thắng.", "Kết thúc trận")) net?.send({ t: "host", do: "end" }); }
  else if (d.do) net?.send({ t: "host", do: d.do as "start" });
  else if (d.kick) { const p = last?.players.find((x) => x.id === d.kick); if (p && (await confirmBox(`Mời “${p.name}” ra khỏi phòng?`, "Điểm của em này trong trận sẽ bị xóa.", "Mời ra"))) net?.send({ t: "kick", id: d.kick }); }
  else if (d.copy !== undefined) { try { await navigator.clipboard.writeText(link()); b.lastChild!.textContent = "Đã chép"; } catch { prompt("Đường link vào phòng:", link()); } }
  else if (d.report !== undefined) {
    const r = await fetch(`/api/rooms/${room.pin}/report`, { headers: { Authorization: `Bearer ${room.host}` } });
    if (r.ok) { await saveReport((await r.json()) as Report); saved = true; }
    else void confirmBox("Chưa tải được báo cáo", ((await r.json()) as { error: string }).error, "");
  } else if (d.quit !== undefined) {
    const ask = !last ? ["Bỏ phòng này?", "Nếu trận còn chạy, trận sẽ dừng và cả lớp phải vào phòng mới.", "Bỏ phòng"]
      : last.phase === "running" ? ["Dừng game và mở game mới?", "Cả lớp sẽ về chỗ nhập mã phòng. Kết quả trận này bị xóa. Muốn giữ báo cáo thì chọn Kết thúc sớm trước.", "Dừng game"]
      : last.phase === "ended" ? (saved ? null : ["Chưa tải báo cáo, vẫn mở trận mới?", "Mở trận mới là kết quả trận này bị xóa.", "Mở trận mới"])
      : last.players.length ? ["Hủy phòng này?", "Các em đang chờ sẽ về chỗ nhập mã phòng mới.", "Hủy phòng"] : null;
    if (ask && !(await confirmBox(ask[0], ask[1], ask[2]))) return;
    if (!room) return; // phòng tự đóng trong lúc hộp hỏi đang mở
    const { pin, host } = room;
    quitting = true;
    const ok = await fetch(`/api/rooms/${pin}`, { method: "DELETE", headers: { Authorization: `Bearer ${host}` } }).then((r) => r.ok || r.status === 403, () => false);
    quitting = false;
    // Đang điều khiển được mà dừng không xong thì giữ phòng lại, kẻo cả lớp kẹt trong game cũ.
    if (!ok && last) return void confirmBox("Chưa dừng được game", "Bạn kiểm tra mạng rồi bấm lại nhé.", "");
    if (room?.pin !== pin) return; // máy chủ đã báo đóng và trang đã về chỗ tạo phòng
    forget(); showSetup();
  }
});

function confirmBox(title: string, text: string, yes: string): Promise<boolean> {
  return new Promise((done) => {
    const d = document.createElement("dialog");
    d.innerHTML = `<h2>${esc(title)}</h2><p style="margin-top:10px">${esc(text)}</p><form method="dialog" class="row"><button class="btn" value="">${yes ? "Quay lại" : "Đóng"}</button>${yes ? `<button class="btn warn" value="y">${esc(yes)}</button>` : ""}</form>`;
    d.onclose = () => { done(d.returnValue === "y"); d.remove(); };
    document.body.append(d);
    d.showModal();
  });
}

if (room) enter(); else showSetup();
