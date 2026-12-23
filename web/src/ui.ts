import "@fontsource-variable/lexend";
import "@fontsource/bungee/latin.css";
import "@fontsource/bungee/latin-ext.css";
import "@fontsource/bungee/vietnamese.css";
import "./style.css";
import type { Game } from "../../src/config";
import { emblemSVG } from "./art";
import { fishSVG } from "./brand/lake";
import { citadelSVG } from "./brand/isle";

sessionStorage.removeItem("taiLai"); // trang đã tải đủ

export const $ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel)!;

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
export const vn = (n: number) => Math.round(n).toLocaleString("vi-VN");

/** Chỉ thay nội dung khi thật sự đổi, để không mất tiêu điểm bàn phím mỗi giây. */
export function paint(el: HTMLElement, html: string) {
  if (el.dataset.html === html) return;
  el.dataset.html = html;
  el.innerHTML = html;
}
const TITLE: Record<Game | "all", [string, string, string]> = {
  race: ["Đường đua", "Tử thần", emblemSVG], fish: ["Hồ", "Câu cá", fishSVG("rong")], isle: ["Thế giới", "Hậu tận thế", citadelSVG("#f2b92c", 1)], all: ["Câu hỏi", "Tương tác", emblemSVG],
};
/** Chưa biết phòng chơi trò nào thì dùng tên chung. */
export const logo = (tag: "h1" | "div" = "h1", game: Game | "all" = "all") => { const [a, b, badge] = TITLE[game]; return `<${tag} class="logo"><span class="logo-badge">${badge}</span><span class="logo-text"><small>${a}</small>${b}</span></${tag}>`; };

const line = (d: string) => `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const UI = {
  play: line('<path d="M7 4.500 L19 12 L7 19.500Z"/>'),
  pause: line('<path d="M8 5v14M16 5v14"/>'),
  stop: line('<path d="M5 21V4M5 4h13l-3 4.500 3 4.500H5"/>'),
  download: line('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>'),
  upload: line('<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>'),
  screen: line('<rect x="3" y="4" width="18" height="12" rx="1.500"/><path d="M8 20h8M12 16v4"/>'),
  remove: line('<path d="M6 6l12 12M18 6L6 18"/>'),
  copy: line('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>'),
  sound: line('<path d="M4 10v4h4l5 4V6L8 10zM17 9a4 4 0 0 1 0 6"/>'),
  mute: line('<path d="M4 10v4h4l5 4V6L8 10zM17 10l4 4M21 10l-4 4"/>'),
  ok: line('<path d="M5 12.500l4.500 4.500L19 7.500"/>'),
};
