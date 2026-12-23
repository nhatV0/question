import { GAMES, minutesFor, type Game } from "./config";
import type { Mode, Question } from "./engine";
export { Room } from "./room";

const err = (status: number, text: string) => Response.json({ error: text }, { status });
const LIMIT = { body: 1_000_000, questions: 500, text: 1000, option: 300, explain: 600 };

function readQuestions(v: unknown): Question[] | null {
  if (!Array.isArray(v) || !v.length || v.length > LIMIT.questions) return null;
  const out: Question[] = [];
  for (const q of v) {
    const { text, options, correct, explain } = (q ?? {}) as Record<string, unknown>;
    if (typeof text !== "string" || !text.trim() || text.length > LIMIT.text) return null;
    if (!Array.isArray(options) || options.length < 2 || options.length > 6) return null;
    if (!options.every((o) => typeof o === "string" && o.trim() && o.length <= LIMIT.option)) return null;
    if (!Number.isInteger(correct) || (correct as number) < 0 || (correct as number) >= options.length) return null;
    if (typeof explain !== "string" || explain.length > LIMIT.explain) return null;
    out.push({ text, options: options as string[], correct: correct as number, explain });
  }
  return out;
}

async function createRoom(req: Request, env: Env): Promise<Response> {
  const raw = await req.arrayBuffer();
  if (raw.byteLength > LIMIT.body) return err(413, "Bộ câu hỏi quá lớn.");
  let b: Record<string, unknown>;
  try { b = JSON.parse(new TextDecoder().decode(raw)); } catch { return err(400, "Dữ liệu không đọc được."); }
  const qs = readQuestions(b?.questions);
  if (!qs) return err(400, "Bộ câu hỏi không hợp lệ.");
  if (b.mode !== "team" && b.mode !== "solo") return err(400, "Chế độ chơi không hợp lệ.");
  const game = b.game ?? "race";
  if (!(GAMES as readonly unknown[]).includes(game)) return err(400, "Không có trò chơi này.");
  if (!(minutesFor(game as Game) as readonly unknown[]).includes(b.minutes)) return err(400, "Thời gian trận không hợp lệ.");
  for (let i = 0; i < 8; i++) {
    const pin = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
    const host = await env.ROOM.getByName(pin).create(pin, qs, b.mode as Mode, b.minutes as number, game as Game);
    if (host) return Response.json({ pin, host });
  }
  return err(503, "Chưa tạo được phòng, thử lại nhé.");
}

export default {
  async fetch(req, env): Promise<Response> {
    const { pathname } = new URL(req.url);
    if (pathname === "/api/rooms" && req.method === "POST") return createRoom(req, env);
    const m = pathname.match(/^\/api\/rooms\/(\d{6})(\/ws|\/report)?$/);
    if (!m) return err(404, "Không có đường dẫn này.");
    const room = env.ROOM.getByName(m[1]);
    if (m[2] === "/ws") {
      if (req.headers.get("Upgrade") !== "websocket") return err(426, "Cần kết nối WebSocket.");
      return room.fetch(req);
    }
    if (m[2] === "/report") {
      const r = await room.report(req.headers.get("Authorization")?.replace("Bearer ", "") ?? "");
      return r ? Response.json(r) : err(403, "Không có quyền xem báo cáo, hoặc phòng đã đóng.");
    }
    if (req.method === "DELETE") {
      const ok = await room.stop(req.headers.get("Authorization")?.replace("Bearer ", "") ?? "");
      return ok ? Response.json({ ok }) : err(403, "Máy này không có quyền điều khiển phòng.");
    }
    const game = await room.open();
    return game ? Response.json({ ok: true, game }) : err(404, "Không có phòng này.");
  },
} satisfies ExportedHandler<Env>;
