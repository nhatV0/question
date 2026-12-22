import { expect, it } from "vitest";
import { parseRows } from "./excel";

const head = ["Câu hỏi", "Đáp án A", "Đáp án B", "Đáp án C", "Đáp án D", "Đáp án đúng", "Giải thích"];
it("đọc đúng mẫu, nhận cả chữ cái lẫn nội dung đáp án, bỏ dòng trống", () => {
  const r = parseRows([head, ["1 + 1?", 1, 2, null, null, "b", "Vì 1 + 1 = 2"], [null, null], ["Hoa nào?", "Lan", "Huệ", "Mai", null, "Mai", null]]);
  expect(r.errors).toEqual([]);
  expect(r.questions).toEqual([
    { text: "1 + 1?", options: ["1", "2"], correct: 1, explain: "Vì 1 + 1 = 2" },
    { text: "Hoa nào?", options: ["Lan", "Huệ", "Mai"], correct: 2, explain: "" },
  ]);
});
it("báo lỗi theo đúng số dòng trong Excel và vẫn giữ các dòng tốt", () => {
  const r = parseRows([["Bộ ôn tập"], head, ["Tốt", "a", "b", null, null, "A", ""], ["Thiếu đáp án", "a", null, null, null, "A", ""], ["Sai cột đúng", "a", "b", null, null, "D", ""], ["Hở giữa", "a", null, "c", null, "A", ""]]);
  expect(r.questions).toHaveLength(1);
  expect(r.errors.map((e) => e.slice(0, 6))).toEqual(["Dòng 4", "Dòng 5", "Dòng 6"]);
});
it("nói rõ khi không phải file mẫu", () => expect(parseRows([["a", "b"]]).errors[0]).toContain("Câu hỏi"));
