// Toàn bộ hình của trò Đường đua tử thần, vẽ bằng SVG. Một phong cách: nét viền nâu đậm, tô mảng phẳng, tông cát và rỉ sét, điểm xanh ngọc.
export const INK = "#2a1710";
const RUST = "#a4532a", RUST_D = "#7a3a1e", STEEL = "#8d8478", STEEL_D = "#5f574e", STEEL_L = "#b9b0a1", TEAL = "#2fb5a8", TEAL_D = "#1d7f77";

export function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
const svg = (w: number, h: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><g stroke="${INK}" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
export const dataUrl = (s: string) => `data:image/svg+xml,${encodeURIComponent(s)}`;
const rivets = (pts: [number, number][]) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="${INK}" stroke="none"/>`).join("");

// ---- Xe tăng: khung 520 x 320, quay mặt sang phải ----
export const TANK = { w: 520, h: 320, ground: 306, wheels: [[96, 262, 27], [164, 268, 25], [230, 268, 25], [296, 268, 25], [362, 268, 25], [428, 258, 29]] as const };
export type TankLook = { color: string; engine: number; treads: number };
/** Gộp cấp động cơ thành 3 dáng xe để nhìn từ cuối lớp vẫn nhận ra xe đã mạnh lên. */
export const engineTier = (lv: number) => (lv >= 6 ? 2 : lv >= 2 ? 1 : 0);

export function tankSVG({ color, engine, treads }: TankLook, withWheels = true): string {
  const c = color, cd = shade(color, -0.3), cl = shade(color, 0.32);
  const tier = engineTier(engine);
  const pipes = tier === 0
    ? `<path d="M70 150 L52 96 L70 90 L92 146Z" fill="${STEEL}" stroke-width="6"/><path d="M50 98 L72 91" stroke-width="9"/>`
    : `<path d="M58 158 L26 62 L50 54 L86 150Z" fill="${STEEL_L}" stroke-width="6"/><path d="M92 152 L70 48 L95 43 L122 150Z" fill="${STEEL}" stroke-width="6"/>
       <path d="M23 64 L53 54 M67 50 L98 43" stroke-width="10"/><path d="M36 92 L60 85 M44 116 L68 108 M79 84 L102 80 M85 112 L109 108" stroke-width="5"/>`;
  const block = tier === 2
    ? `<path d="M66 158 L74 104 L156 100 L166 158Z" fill="${RUST}" stroke-width="6"/><path d="M80 118 H152 M78 132 H156 M76 146 H160" stroke-width="5"/>
       <path d="M88 102 L92 74 L142 72 L148 100Z" fill="${TEAL}" stroke-width="6"/><path d="M104 74 L103 100 M118 73 V100 M132 73 L134 100" stroke-width="4"/>`
    : tier === 1 ? `<path d="M76 160 L82 118 L150 116 L158 160Z" fill="${RUST}" stroke-width="6"/><path d="M88 131 H148 M86 145 H152" stroke-width="5"/>` : "";
  const track = `<path d="M74 214 H446 C486 214 496 246 470 276 C458 296 440 304 420 304 H104 C76 304 58 296 48 274 C34 240 42 214 74 214Z" fill="#3d322b" stroke-width="8"/>
    <path d="M80 230 H440 C470 230 474 250 456 268 C446 282 436 288 418 288 H106 C84 288 74 282 66 266 C54 242 60 230 80 230Z" fill="#1f1713" stroke="none"/>`;
  const spikes = treads > 0
    ? Array.from({ length: 12 }, (_, i) => { const x = 104 + i * 28; return `<path d="M${x - 9} 303 L${x} ${312 + treads * 2} L${x + 9} 303Z" fill="${STEEL_L}" stroke-width="4"/>`; }).join("") +
      `<path d="M470 224 L500 226 L484 246Z M478 262 L502 276 L474 280Z M48 226 L22 226 L40 246Z M42 262 L20 278 L50 280Z" fill="${STEEL_L}" stroke-width="5"/>`
    : "";
  const wheels = withWheels ? TANK.wheels.map(([x, y, r]) => wheelSVG(x, y, r)).join("") : "";
  return svg(TANK.w, TANK.h, `
    ${pipes}${block}
    <!-- cần ăng-ten và cờ đội -->
    <path d="M196 96 L178 14" stroke-width="6"/><path d="M179 16 C156 6 142 26 112 14 L122 32 L112 50 C142 60 160 42 186 50Z" fill="${c}" stroke-width="6"/><path d="M122 32 L112 50 C142 60 160 42 186 50 L183 36 C160 32 144 44 122 32Z" fill="${cd}" stroke="none"/>
    <!-- nòng pháo -->
    <path d="M330 108 L452 98 L453 124 L332 138Z" fill="${STEEL}" stroke-width="7"/><path d="M334 128 L451 116 L452 123 L333 137Z" fill="${STEEL_D}" stroke="none"/>
    <path d="M446 90 L486 87 L488 131 L448 132Z" fill="${STEEL_L}" stroke-width="7"/><path d="M462 90 V130 M474 89 V130" stroke-width="5"/>
    <path d="M368 102 L388 100 L390 134 L370 136Z" fill="${TEAL}" stroke-width="5"/>
    <!-- tháp pháo -->
    <path d="M176 156 L190 104 C196 88 212 80 232 80 H296 C322 80 336 96 342 116 L352 156Z" fill="${c}" stroke-width="8"/>
    <path d="M182 136 L176 156 H352 L347 136Z" fill="${cd}" stroke="none"/><path d="M204 98 C210 91 220 89 232 89 H280" fill="none" stroke="${cl}" stroke-width="7"/>
    <path d="M176 156 L190 104 C196 88 212 80 232 80 H296 C322 80 336 96 342 116 L352 156Z" fill="none" stroke-width="8"/>
    <path d="M236 80 L240 64 H286 L292 80Z" fill="${STEEL}" stroke-width="7"/><path d="M232 64 H294" stroke-width="9"/>
    <path d="M276 106 L322 104 L330 126 L280 128Z" fill="#1d2a2b" stroke-width="6"/><path d="M286 111 L304 110 L298 122 L287 123Z" fill="${TEAL}" stroke="none"/>
    <path d="M206 112 L250 108 L254 138 L208 142Z" fill="${RUST}" stroke-width="5"/>${rivets([[215, 119], [243, 116], [217, 134], [245, 131]])}
    <!-- thân xe -->
    <path d="M50 172 L88 152 H398 L462 178 L478 224 H40Z" fill="${RUST}" stroke-width="8"/>
    <path d="M44 204 L40 224 H478 L471 204Z" fill="${RUST_D}" stroke="none"/>
    <path d="M150 156 H262 L254 202 H140Z" fill="${c}" stroke-width="5"/><path d="M146 184 L140 202 H254 L257 184Z" fill="${cd}" stroke="none"/><path d="M150 156 H262 L254 202 H140Z" fill="none" stroke-width="5"/>
    <path d="M276 162 L346 160 L352 198 L282 202Z" fill="${STEEL}" stroke-width="5"/><path d="M280 186 L282 202 L352 198 L350 184Z" fill="${STEEL_D}" stroke="none"/>
    <path d="M62 176 L118 170 L112 200 L54 202Z" fill="${STEEL_L}" stroke-width="5"/><path d="M76 176 L70 200 M92 174 L86 200" stroke-width="4"/>
    ${rivets([[160, 164], [250, 164], [150, 194], [244, 194], [286, 169], [338, 167], [290, 194], [343, 191]])}
    <path d="M366 166 L398 166 L436 182 L440 200 H370Z" fill="${TEAL_D}" stroke-width="5"/><path d="M378 176 L396 176 L418 186" fill="none" stroke="${TEAL}" stroke-width="6"/>
    <path d="M50 172 L88 152 H398 L462 178 L478 224 H40Z" fill="none" stroke-width="8"/>
    <circle cx="456" cy="194" r="11" fill="#ffe08a" stroke-width="6"/>
    <!-- mũi húc có gai -->
    <path d="M464 206 L492 200 L500 246 L470 250Z" fill="${STEEL}" stroke-width="7"/><path d="M492 202 L518 210 L495 222Z M495 224 L519 236 L499 244Z" fill="${STEEL_L}" stroke-width="5"/>
    ${track}${spikes}${wheels}`);
}

function wheelSVG(x: number, y: number, r: number): string {
  return `<g transform="translate(${x} ${y})"><circle r="${r}" fill="${STEEL}" stroke-width="7"/><circle r="${r * 0.55}" fill="${STEEL_D}" stroke-width="4"/>
    ${[0, 72, 144, 216, 288].map((a) => `<circle cx="${Math.cos((a * Math.PI) / 180) * r * 0.76}" cy="${Math.sin((a * Math.PI) / 180) * r * 0.76}" r="2.6" fill="${INK}" stroke="none"/>`).join("")}<circle r="${r * 0.2}" fill="${STEEL_L}" stroke-width="3"/></g>`;
}
export const wheelIcon = (r: number) => svg(r * 2 + 10, r * 2 + 10, wheelSVG(r + 5, r + 5, r));

// ---- Vật thể trên đường ----
export const mineSVG = svg(90, 60, `<path d="M14 52 C14 30 26 20 45 20 S76 30 76 52Z" fill="${STEEL_D}" stroke-width="6"/><path d="M18 44 C20 32 30 26 42 26" fill="none" stroke="${STEEL_L}" stroke-width="5"/>
  <path d="M45 20 V8 M22 28 L13 18 M68 28 L77 18" stroke-width="7"/><circle cx="45" cy="38" r="8" fill="#ff5a3c" stroke-width="5"/><path d="M6 53 H84" stroke-width="7"/>`);
export const crateSVG = svg(120, 110, `<path d="M14 38 H106 V102 H14Z" fill="#c98a45" stroke-width="7"/><path d="M14 78 H106 V102 H14Z" fill="#9c6630" stroke="none"/><path d="M8 26 H112 V44 H8Z" fill="${TEAL}" stroke-width="7"/><path d="M14 38 H106 V102 H14Z" fill="none" stroke-width="7"/>
  <path d="M28 46 V100 M92 46 V100" stroke-width="5"/><circle cx="60" cy="73" r="17" fill="#ffd257" stroke-width="6"/><path d="M60 64 V82 M53 73 H67" stroke-width="6"/>`);
export const puddleSVG = svg(180, 50, `<path d="M10 30 C10 14 40 18 56 12 C84 2 110 12 128 14 C156 12 174 20 170 32 C164 46 120 44 90 45 C50 47 12 46 10 30Z" fill="#6b4526" stroke-width="6"/><path d="M40 26 C60 18 84 20 98 20" fill="none" stroke="#94683f" stroke-width="6"/><circle cx="130" cy="28" r="6" fill="#94683f" stroke="none"/>`);
export const signSVG = svg(200, 240, `<path d="M92 8 H110 V236 H92Z" fill="${RUST_D}" stroke-width="7"/><path d="M96 20 H168 L194 46 L168 72 H96Z" fill="${TEAL}" stroke-width="7"/><path d="M104 84 H34 L8 110 L34 136 H104Z" fill="#f2b92c" stroke-width="7"/>
  <path d="M126 46 H160 M148 34 L161 46 L148 58" fill="none" stroke-width="8"/><path d="M76 110 H42 M54 98 L41 110 L54 122" fill="none" stroke-width="8"/>${rivets([[104, 34], [104, 58], [96, 98], [96, 122]])}`);
export function gateSVG(kind: "start" | "finish"): string {
  const checks = Array.from({ length: 24 }, (_, i) => `<rect x="${44 + (i % 12) * 26}" y="${50 + Math.floor(i / 12) * 26}" width="26" height="26" fill="${(i + Math.floor(i / 12)) % 2 ? "#fff6e3" : INK}" stroke="none"/>`).join("");
  return svg(400, 420, `<path d="M36 40 H66 V416 H30Z M334 40 H364 L370 416 H334Z" fill="${RUST}" stroke-width="8"/><path d="M36 150 L64 190 M64 150 L36 190 M34 250 L64 290 M64 250 L34 290 M334 150 L364 190 M364 150 L334 190 M334 250 L366 290 M366 250 L334 290" stroke-width="6"/>
    ${kind === "finish" ? checks + `<path d="M44 50 H356 V102 H44Z" fill="none" stroke-width="8"/>` : `<path d="M44 50 H356 V102 H44Z" fill="${TEAL}" stroke-width="8"/><path d="M96 76 H290 M270 62 L292 76 L270 90" fill="none" stroke="#fff6e3" stroke-width="10"/>`}
    <circle cx="50" cy="32" r="17" fill="#ff5a3c" stroke-width="7"/><circle cx="350" cy="32" r="17" fill="#ff5a3c" stroke-width="7"/><path d="M20 416 H76 M324 416 H380" stroke-width="12"/>`);
}
export const podiumSVG = svg(720, 260, `<path d="M20 130 H250 V254 H20Z" fill="${STEEL}" stroke-width="8"/><path d="M470 160 H700 V254 H470Z" fill="${RUST}" stroke-width="8"/><path d="M244 70 H476 V254 H244Z" fill="${TEAL}" stroke-width="8"/>
  <path d="M20 130 H250 V150 H20Z" fill="${STEEL_L}" stroke-width="6"/><path d="M470 160 H700 V180 H470Z" fill="#c97745" stroke-width="6"/><path d="M244 70 H476 V92 H244Z" fill="#63d6ca" stroke-width="6"/>
  ${rivets([[40, 170], [230, 170], [40, 236], [230, 236], [264, 112], [456, 112], [264, 236], [456, 236], [490, 200], [680, 200], [490, 236], [680, 236]])}
  <g font-family="Bungee,sans-serif" font-size="84" text-anchor="middle" fill="#fff6e3" stroke-width="10" paint-order="stroke"><text x="360" y="200">1</text><text x="135" y="232" font-size="68">2</text><text x="585" y="240" font-size="54">3</text></g>`);

// ---- Biểu tượng cửa hàng: khung 64 x 64 ----
const icon = (b: string) => svg(64, 64, `<g stroke-width="4">${b}</g>`);
export const ICONS: Record<string, string> = {
  coin: icon(`<circle cx="32" cy="32" r="26" fill="#f2b92c"/><path d="M12 40 A22 22 0 0 0 52 40 A24 24 0 0 1 12 40" fill="#c98a12" stroke="none"/><circle cx="32" cy="32" r="17" fill="#ffd766"/><path d="M32 22 L35 29 L42 29.500 L36.500 34 L38.500 41.500 L32 37.500 L25.500 41.500 L27.500 34 L22 29.500 L29 29Z" fill="#fff6e3" stroke-width="3"/>`),
  engine: icon(`<path d="M8 28 H18 V20 H42 L50 28 H58 V48 H50 L44 54 H18 V46 H8Z" fill="${RUST}"/><path d="M8 38 H58 V48 H50 L44 54 H18 V46 H8Z" fill="${RUST_D}" stroke="none"/><path d="M8 28 H18 V20 H42 L50 28 H58 V48 H50 L44 54 H18 V46 H8Z" fill="none"/><path d="M22 20 V10 H38 V20" fill="${TEAL}"/><path d="M18 10 H42"/><path d="M35 24 L26 38 H33 L30 49 L41 34 H34Z" fill="#ffd766" stroke-width="3"/>`),
  treads: icon(`<path d="M16 20 H48 C60 20 60 46 48 46 H16 C4 46 4 20 16 20Z" fill="#4a3d35"/><circle cx="18" cy="33" r="7" fill="${STEEL_L}"/><circle cx="32" cy="33" r="7" fill="${STEEL_L}"/><circle cx="46" cy="33" r="7" fill="${STEEL_L}"/><path d="M12 47 L16 56 L21 47Z M27 47 L32 56 L37 47Z M43 47 L48 56 L52 47Z M12 19 L16 10 L21 19Z M27 19 L32 10 L37 19Z M43 19 L48 10 L52 19Z" fill="${TEAL}" stroke-width="3"/>`),
  rocket: icon(`<g transform="rotate(45 32 32)"><path d="M24 48 L32 63 L40 48Z" fill="#ff7a2f"/><path d="M28 48 L32 56 L36 48Z" fill="#ffd766" stroke="none"/><path d="M22 36 L12 48 H24Z M42 36 L52 48 H40Z" fill="${TEAL}"/><path d="M32 2 C44 12 44 32 41 48 H23 C20 32 20 12 32 2Z" fill="#fff6e3"/><path d="M32 2 C39 8 41.500 14 42 20 H22 C22.500 14 25 8 32 2Z" fill="#e5484d"/><circle cx="32" cy="29" r="5.500" fill="${TEAL}"/></g>`),
  mud: icon(`<path d="M32 6 C36 16 46 12 48 20 C50 26 60 26 58 36 C57 44 50 44 48 50 C44 60 36 54 30 58 C22 60 20 52 13 50 C4 46 8 38 7 32 C6 22 18 24 20 17 C22 10 28 14 32 6Z" fill="#7a4e2b"/><path d="M20 30 C22 22 30 22 34 22" fill="none" stroke="#b07f4f" stroke-width="5"/><circle cx="42" cy="38" r="5" fill="#a06f42" stroke="none"/><circle cx="28" cy="44" r="3.500" fill="#a06f42" stroke="none"/>`),
  mine: icon(`<path d="M32 4 V14 M8 20 L16 26 M56 20 L48 26 M6 42 H13 M58 42 H51" stroke-width="6"/><circle cx="32" cy="36" r="21" fill="${STEEL_D}"/><path d="M17 32 C19 23 26 20 32 20" fill="none" stroke="${STEEL_L}" stroke-width="5"/><circle cx="32" cy="38" r="8.500" fill="#ff5a3c"/><circle cx="29.500" cy="35.500" r="2.500" fill="#ffd0c2" stroke="none"/>`),
  shield: icon(`<path d="M32 5 L56 13 C57 36 50 50 32 60 C14 50 7 36 8 13Z" fill="${TEAL}"/><path d="M32 5 L56 13 C57 36 50 50 32 60Z" fill="${TEAL_D}" stroke="none"/><path d="M32 5 L56 13 C57 36 50 50 32 60 C14 50 7 36 8 13Z" fill="none"/><path d="M20 31 L29 40 L45 22" fill="none" stroke="#fff6e3" stroke-width="7"/>`),
  repair: icon(`<g transform="rotate(45 32 32)"><path d="M26 24 H38 V58 C38 63 26 63 26 58Z" fill="${RUST}"/><path d="M20 4 V16 L26 21 H38 L44 16 V4 C54 10 52 26 40 29 H24 C12 26 10 10 20 4Z" fill="${STEEL_L}"/><circle cx="32" cy="55" r="2.500" fill="${INK}" stroke="none"/></g>`),
  storm: icon(`<circle cx="32" cy="32" r="26" fill="#b7e04a"/><path d="M32 32 L21 13 A22 22 0 0 1 43 13Z M32 32 L54 32 A22 22 0 0 1 43 51Z M32 32 L21 51 A22 22 0 0 1 10 32Z" fill="${INK}" stroke="none"/><circle cx="32" cy="32" r="6" fill="${INK}" stroke="#b7e04a"/>`),
};
/** Huy hiệu cạnh logo: bánh răng gai với đầu lâu cười, không máu me. */
export const emblemSVG = svg(200, 200, `<path d="${Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6, b = a + 0.16, c = a + 0.36; const p = (r: number, t: number) => `${(100 + Math.cos(t) * r).toFixed(1)} ${(100 + Math.sin(t) * r).toFixed(1)}`; return `${i ? "L" : "M"}${p(76, a - 0.16)} L${p(95, a - 0.09)} L${p(95, a + 0.09)} L${p(76, b)} L${p(76, c)}`; }).join(" ")}Z" fill="${RUST}" stroke-width="7"/>
  <circle cx="100" cy="100" r="62" fill="${TEAL}" stroke-width="7"/><path d="M58 92 C58 62 78 50 100 50 S142 62 142 92 C142 106 136 112 130 116 V134 C130 142 70 142 70 134 V116 C64 112 58 106 58 92Z" fill="#fff6e3" stroke-width="7"/>
  <path d="M66 84 H134 L130 104 C124 114 108 112 104 100 H96 C92 112 76 114 70 104Z" fill="${INK}"/><path d="M76 90 L90 90 L84 100Z M110 90 H124 L118 100Z" fill="${TEAL}" stroke="none"/><path d="M58 84 H142" stroke-width="8"/><path d="M82 126 V138 M94 127 V140 M106 127 V140 M118 126 V138" stroke-width="5"/><path d="M96 116 L100 110 L104 116" fill="none" stroke-width="5"/>`);
