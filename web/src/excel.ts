import { readSheet } from "read-excel-file/browser";
import writeXlsx from "write-excel-file/browser";
import type { Question } from "../../src/engine";
import type { Report } from "../../src/protocol";

const LETTERS = "ABCDEF";
const plain = (v: unknown) => String(v ?? "").normalize("NFC").trim();
const fold = (v: unknown) => plain(v).toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");

export type ReadResult = { questions: Question[]; errors: string[] };

export function parseRows(rows: unknown[][]): ReadResult {
  const errors: string[] = [];
  const h = rows.findIndex((r) => r.some((c) => fold(c).startsWith("cau hoi")));
  if (h < 0) return { questions: [], errors: ["Không thấy cột “Câu hỏi”. Bạn dùng đúng file mẫu nhé."] };
  const head = rows[h].map(fold);
  const col = (f: (s: string) => boolean) => head.findIndex(f);
  const cq = col((s) => s.startsWith("cau hoi")), cc = col((s) => s.startsWith("dap an dung")), ce = col((s) => s.startsWith("giai thich"));
  const co = [...LETTERS].map((l) => col((s) => s === `dap an ${l.toLowerCase()}`)).filter((i) => i >= 0);
  if (cc < 0) errors.push("Thiếu cột “Đáp án đúng”.");
  if (co.length < 2) errors.push("Cần ít nhất hai cột “Đáp án A”, “Đáp án B”.");
  if (errors.length) return { questions: [], errors };

  const questions: Question[] = [];
  rows.slice(h + 1).forEach((r, k) => {
    const at = `Dòng ${h + k + 2}`;
    if (r.every((c) => !plain(c))) return;
    const text = plain(r[cq]);
    if (!text) return void errors.push(`${at}: thiếu nội dung câu hỏi.`);
    const cells = co.map((i) => plain(r[i]));
    const n = cells.findLastIndex((c) => c) + 1;
    if (n < 2) return void errors.push(`${at}: cần ít nhất hai đáp án.`);
    if (cells.slice(0, n).some((c) => !c)) return void errors.push(`${at}: có đáp án bị bỏ trống ở giữa.`);
    const options = cells.slice(0, n);
    const key = plain(r[cc]);
    let correct = key.length === 1 ? LETTERS.indexOf(key.toUpperCase()) : -1;
    if (correct < 0) correct = options.findIndex((o) => o.toLowerCase() === key.toLowerCase());
    if (correct < 0 || correct >= n) return void errors.push(`${at}: cột “Đáp án đúng” phải là ${[...LETTERS.slice(0, n)].join(", ")}.`);
    if (text.length > 1000 || options.some((o) => o.length > 300)) return void errors.push(`${at}: câu hỏi hoặc đáp án quá dài.`);
    questions.push({ text, options, correct, explain: ce < 0 ? "" : plain(r[ce]).slice(0, 600) });
  });
  if (questions.length > 500) return { questions: [], errors: ["Một bộ tối đa 500 câu. Bạn tách file ra nhé."] };
  return { questions, errors };
}
export const readQuestions = async (f: File) => parseRows((await readSheet(f)) as unknown[][]);

type Cell = string | number | { value: string | number; fontWeight?: "bold"; backgroundColor?: string; textColor?: string; wrap?: boolean; alignVertical?: "top" } | null;
const H = (value: string): Cell => ({ value, fontWeight: "bold", backgroundColor: "#7a3a1e", textColor: "#ffffff", wrap: true });
const T = (value: string): Cell => ({ value, wrap: true, alignVertical: "top" });

export async function saveTemplate(sample: Question[]) {
  const data: Cell[][] = [
    ["Câu hỏi", "Đáp án A", "Đáp án B", "Đáp án C", "Đáp án D", "Đáp án đúng", "Giải thích"].map(H),
    ...sample.map((q) => [T(q.text), ...[0, 1, 2, 3].map((i) => (q.options[i] ? T(q.options[i]) : null)), T(LETTERS[q.correct]), T(q.explain)]),
  ];
  await writeXlsx(data, { sheet: "Câu hỏi", stickyRowsCount: 1, columns: [{ width: 48 }, { width: 22 }, { width: 22 }, { width: 22 }, { width: 22 }, { width: 13 }, { width: 52 }] }).toFile("mau-bo-cau-hoi.xlsx");
}

export async function saveReport(r: Report) {
  const total = r.questions.map(() => ({ ok: 0, n: 0 }));
  for (const p of r.players) for (const [qi, ok] of p.log) { total[qi].n++; total[qi].ok += ok; }
  const order = total.map((t, i) => ({ ...t, i })).sort((a, b) => (a.n ? a.ok / a.n : 2) - (b.n ? b.ok / b.n : 2));
  const pct = (ok: number, n: number) => (n ? `${Math.round((ok / n) * 100)}%` : "Chưa ai gặp");
  const fish = r.game === "fish", isle = r.game === "isle";
  const people: Cell[][] = [
    ["Hạng", "Họ tên", ...(r.mode === "team" ? ["Đội"] : []), "Số câu đúng", "Số câu sai", "Tỉ lệ đúng", isle ? "Việc đã làm" : "Xu kiếm được", ...(fish ? ["Xu cuối trận"] : [])].map(H),
    ...r.players.map((p) => [p.rank, p.name, ...(r.mode === "team" ? [p.team] : []), p.ok, p.bad, pct(p.ok, p.ok + p.bad), p.earned, ...(fish ? [p.coins] : [])]),
  ];
  const cars: Cell[][] = [["Hạng", r.mode === "team" ? "Đội" : isle ? "Đảo" : "Xe", isle ? "Điểm đảo" : fish ? "Xu trung bình mỗi bạn" : "Quãng đường (km)"].map(H), ...r.teams.map((x) => [x.rank, x.name, x.score])];
  const qs: Cell[][] = [["Câu", "Nội dung", "Đáp án đúng", "Lượt trả lời", "Lượt đúng", "Tỉ lệ đúng"].map(H), ...order.map((q) => [q.i + 1, T(r.questions[q.i].text), T(r.questions[q.i].answer), q.n, q.ok, pct(q.ok, q.n)])];
  // Ô ghi "đúng/lượt" vì một câu có thể lặp lại nhiều lần trong trận.
  const grid: Cell[][] = [
    [H("Họ tên"), ...r.questions.map((_, i) => H(`Câu ${i + 1}`))],
    ...r.players.map((p) => {
      const c = r.questions.map(() => ({ ok: 0, n: 0 }));
      for (const [qi, ok] of p.log) { c[qi].n++; c[qi].ok += ok; }
      return [p.name, ...c.map((x): Cell => (x.n ? { value: `${x.ok}/${x.n}`, backgroundColor: x.ok === x.n ? "#cfe8cf" : x.ok ? "#fbe7b2" : "#f3c0bb" } : null))];
    }),
  ];
  const day = new Date().toLocaleDateString("sv-SE");
  await writeXlsx([
    { data: people, sheet: "Từng em", stickyRowsCount: 1, columns: [{ width: 7 }, { width: 26 }, { width: 18 }, { width: 13 }, { width: 13 }, { width: 13 }, { width: 13 }] },
    { data: qs, sheet: "Từng câu", stickyRowsCount: 1, columns: [{ width: 7 }, { width: 60 }, { width: 30 }, { width: 12 }, { width: 12 }, { width: 13 }] },
    { data: grid, sheet: "Em theo câu", stickyRowsCount: 1, stickyColumnsCount: 1, columns: [{ width: 26 }, ...r.questions.map(() => ({ width: 8 }))] },
    // Câu cá chơi cá nhân thì không có đội hay xe, trang này trống nên bỏ.
    ...(r.teams.length ? [{ data: cars, sheet: isle ? "Kết quả đảo" : fish ? "Kết quả đội" : "Kết quả đua", columns: [{ width: 7 }, { width: 26 }, { width: 24 }] }] : []),
  ]).toFile(`bao-cao-${day}.xlsx`);
}
