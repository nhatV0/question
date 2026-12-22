// Quy tắc vẽ chung cho cả ba trò. Hình mới chỉ được dùng màu, cỡ nét và các hàm ở đây.
import { shade } from "../art";
export { shade };

/** Bảng màu. Trùng từng mã với hình của trò 1 (art.ts, race.ts); nhóm cuối là màu thêm cho hồ nước, cỏ và người. */
export const C = {
  ink: "#2a1710", cream: "#fff6e3",
  rust: "#a4532a", rustD: "#7a3a1e", rustL: "#c97745",
  steel: "#8d8478", steelD: "#5f574e", steelL: "#b9b0a1",
  teal: "#2fb5a8", tealD: "#1d7f77", tealL: "#63d6ca",
  amber: "#f2b92c", amberD: "#c98a12", amberL: "#ffd766",
  alert: "#ff5a3c", wood: "#c98a45", woodD: "#9c6630",
  mud: "#7a4e2b", mudL: "#a06f42", sand: "#e0a75f", sandL: "#f0cf95", sandD: "#b98654",
  cactus: "#3f7d5a", rubber: "#3d322b",
  water: "#3f9fb0", waterD: "#2b7488", waterL: "#8fd3d3",
  grass: "#93ad4e", grassD: "#6f8a3a",
  skin1: "#f5c896", skin2: "#dd9f68", skin3: "#a96c42", blush: "#e8795a",
} as const;
export const TEAM = { red: "#e5484d", blue: "#3b8eea", yellow: "#f2b92c", green: "#46a758" } as const;

/** Cỡ nét ở khổ gốc (người cao khoảng 280). Khối lớn / khối nhỏ / chi tiết. */
export const LINE = { outer: 8, part: 6, detail: 4 } as const;

export const svg = (w: number, h: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><g stroke="${C.ink}" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;

/** Một khối: tô phẳng, mảng tối cắt gọn trong khối, rồi viền mực đè lên. */
export const form = (d: string, fill: string, line: number = LINE.outer, inside = "") =>
  `<path d="${d}" fill="${fill}" stroke="none"/>${inside}<path d="${d}" fill="none" stroke-width="${line}"/>`;
/** Mảng màu không viền (bóng, sáng). */
export const flat = (d: string, fill: string) => `<path d="${d}" fill="${fill}" stroke="none"/>`;
export const stroke = (d: string, w: number, color: string = C.ink) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"/>`;
/** Ống tay, ống chân, cần câu: nét màu nằm trong nét mực. */
export const limb = (d: string, w: number, color: string, line: number = LINE.outer) => stroke(d, w + line * 1.5) + stroke(d, w, color);
export const dot = (x: number, y: number, r: number, fill: string, line = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${line ? `stroke-width="${line}"` : 'stroke="none"'}/>`;
export const rivets = (...p: [number, number][]) => p.map(([x, y]) => dot(x, y, 3.4, C.ink)).join("");
export const at = (x: number, y: number, body: string, more = "") => `<g transform="translate(${x} ${y})${more ? ` ${more}` : ""}">${body}</g>`;
export const groundShadow = (x: number, y: number, rx: number) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${(rx * 0.2).toFixed(1)}" fill="${C.ink}" opacity=".28" stroke="none"/>`;
/** Đặt một hình đã vẽ vào hình khác, x y là góc trên trái. */
export const place = (s: string, x: number, y: number, w: number, flip = false) => {
  const [, vw] = /viewBox="0 0 ([\d.]+) /.exec(s)!;
  const k = w / +vw;
  return `<g transform="translate(${flip ? x + w : x} ${y}) scale(${flip ? -k : k} ${k})">${s.replace(/^<svg[^>]*>/, "").replace("</svg>", "")}</g>`;
};
