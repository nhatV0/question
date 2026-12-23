// Lớp học giả lập chơi qua mạng thật (WebSocket).
// Dùng: node test/load.mjs [địa chỉ] [số học sinh] [số giây] [team|solo] [race|fish|isle]
const [base = "http://localhost:8787", N = "60", SECS = "60", mode = "team", game = "race"] = process.argv.slice(2);
const n = Number(N), secs = Number(SECS);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pct = (a, p) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))] ?? NaN;

const questions = Array.from({ length: 20 }, (_, i) => ({ text: `Câu ${i}`, options: ["đúng", "sai 1", "sai 2", "sai 3"], correct: 0, explain: "Giải thích thử" }));
const made = await fetch(`${base}/api/rooms`, { method: "POST", body: JSON.stringify({ questions, game, mode, minutes: game === "isle" ? 15 : 5 }) });
if (!made.ok) throw new Error(`Không tạo được phòng: ${made.status}`);
const { pin, host } = await made.json();
console.log(`Phòng ${pin}, ${n} học sinh, ${secs} giây, trò ${game}, chế độ ${mode}`);

const rtt = [], gaps = [], faults = [];
let bytes = 0, answers = 0, rejoined = 0, ending = false;
function open(hello, on) {
  const ws = new WebSocket(`${base.replace(/^http/, "ws")}/api/rooms/${pin}/ws`);
  const ready = new Promise((ok, no) => { ws.onopen = () => { ws.send(JSON.stringify(hello)); ok(); }; ws.onerror = () => no(new Error("không nối được")); });
  ws.onmessage = (e) => { bytes += e.data.length; on(JSON.parse(e.data), ws); };
  return { ws, ready, send: (m) => ws.readyState === 1 && ws.send(JSON.stringify(m)) };
}

class Bot {
  constructor(i) { this.i = i; this.code = ""; this.last = 0; this.coins = 0; }
  async join() {
    this.c = open(this.code ? { t: "hello", role: "student", code: this.code } : { t: "hello", role: "student", name: `Học sinh ${this.i}` }, (m, ws) => this.on(m, ws));
    this.c.ws.onclose = () => { if (!this.leaving && !ending) faults.push(`em ${this.i} bị ngắt`); };
    await this.c.ready;
  }
  on(m, ws) {
    if (ws !== this.c.ws) return;
    if (m.t === "you") this.code = m.code;
    if (m.t === "bye") faults.push(m.text);
    if (m.t === "q") {
      const right = m.opts.indexOf("đúng");
      setTimeout(() => { this.sent = performance.now(); this.c.send({ t: "answer", n: m.n, choice: Math.random() < 0.75 ? right : (right + 1) % 4 }); }, 1500 + Math.random() * 5000);
    }
    if (m.t === "result") { rtt.push(performance.now() - this.sent); answers++; if (!m.ok) setTimeout(() => this.c.send({ t: "next" }), m.wait * 1000); }
    if (m.t === "tick") {
      const now = performance.now();
      if (m.phase === "running" && m.ev.length + 1 && this.beat !== m.left) { if (this.last) gaps.push(now - this.last); this.last = now; this.beat = m.left; }
      this.coins = m.me.coins;
      if (game === "fish") {
        if (m.phase === "running" && Math.random() < 0.12) this.c.send({ t: "buy", item: ["rod", "bucket", "worm", "shrimp", "glow", "tangle"][Math.floor(Math.random() * 6)], target: m.foes[0]?.id });
        return;
      }
      if (game === "isle") {
        if (m.phase !== "running") return;
        if (m.me.acts && Math.random() < 0.3) this.c.send({ t: "act", tool: m.me.job === "digger" ? "land" : ["citadel", "dock", "store", "wall"][Math.floor(Math.random() * 4)] });
        if (Math.random() < 0.03) this.c.send({ t: "job", job: m.isle.food < m.isle.need ? "fisher" : ["digger", "builder"][Math.floor(Math.random() * 2)] });
        return;
      }
      if (m.phase === "running" && Math.random() < 0.12) this.c.send({ t: "buy", item: ["engine", "engine", "treads", "rocket", "mud", "mine", "shield", "repair"][Math.floor(Math.random() * 8)], target: m.rivals[0]?.id });
      if (m.fork && !m.fork.resolved && Math.random() < 0.3) this.c.send({ t: "vote", choice: Math.random() < 0.5 ? 0 : 1 });
    }
  }
  async drop() { // rớt mạng rồi vào lại bằng mã 4 số, xu phải còn nguyên
    const before = this.coins;
    this.leaving = true; this.c.ws.close(); await sleep(1500); this.last = 0;
    this.coins = -1; await this.join(); this.leaving = false; await sleep(600);
    if (this.coins < 0) faults.push(`em ${this.i} không vào lại được`); else { rejoined++; if (this.coins < before - 200) faults.push(`em ${this.i} mất xu`); }
  }
}

let hostView, screenTicks = 0;
const teacher = open({ t: "hello", role: "host", token: host }, (m) => { if (m.t === "tick") hostView = m; });
const screen = open({ t: "hello", role: "screen" }, (m) => { if (m.t === "tick") screenTicks++; });
await Promise.all([teacher.ready, screen.ready]);
const bots = Array.from({ length: n }, (_, i) => new Bot(i + 1));
const t0 = performance.now();
await Promise.all(bots.map((b) => b.join())); // cả lớp quét QR cùng lúc
while (hostView?.players.length !== n && performance.now() - t0 < 15000) await sleep(50);
console.log(`Vào phòng: ${hostView.players.length}/${n} em trong ${Math.round(performance.now() - t0)} ms`);
if (process.env.WAIT) await sleep(Number(process.env.WAIT));
bytes = 0;
teacher.send({ t: "host", do: "start" });
await sleep(secs * 400);
await Promise.all(bots.slice(0, Math.ceil(n / 6)).map((b) => b.drop()));
await sleep(secs * 600 - 2100);
const used = bytes;
ending = true;
teacher.send({ t: "host", do: "end" });
await sleep(1500);
const denied = await fetch(`${base}/api/rooms/${pin}/report`);
const report = await (await fetch(`${base}/api/rooms/${pin}/report`, { headers: { Authorization: `Bearer ${host}` } })).json();
const logged = report.players.reduce((s, p) => s + p.log.length, 0);
if (denied.status !== 403) faults.push("báo cáo xem được mà không cần quyền");
if (report.players.length !== n) faults.push("báo cáo thiếu học sinh");
if (logged !== answers) faults.push(`báo cáo có ${logged} lượt, học sinh đã trả lời ${answers}`);
if (hostView.phase !== "ended") faults.push("trận chưa kết thúc");
console.log(`Trả lời: ${answers} lượt. Phản hồi: giữa ${pct(rtt, 0.5).toFixed(0)} ms, 95% dưới ${pct(rtt, 0.95).toFixed(0)} ms, chậm nhất ${Math.max(...rtt).toFixed(0)} ms`);
console.log(`Nhịp cập nhật: giữa ${pct(gaps, 0.5).toFixed(0)} ms, 95% dưới ${pct(gaps, 0.95).toFixed(0)} ms`);
console.log(`Vào lại bằng mã: ${rejoined}/${Math.ceil(n / 6)}. Băng thông mỗi em: ${(used / 1024 / secs / (n + 2)).toFixed(1)} KB/giây`);
console.log(faults.length ? `LỖI (${faults.length}): ${[...new Set(faults)].slice(0, 8).join("; ")}` : "Không có lỗi.");
process.exit(faults.length ? 1 : 0);
