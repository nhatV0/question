// Mọi con số cân bằng của game nằm ở đây. Chỉnh sau khi chơi thử với lớp thật.
export const MAX_PLAYERS = 100;
export const MINUTES = [5, 10, 15, 20, 30, 45] as const;

/** Độ dài đường đua (km) theo số phút. Mốc chuẩn: 10 phút = 1.500 km. */
export const TRACK_KM: Record<number, number> = { 5: 660, 10: 1500, 15: 2550, 20: 3800, 30: 6500, 45: 11500 };

export const BASE_SPEED = 100; // km/h trong game; 1 phút thật = 1 giờ game
export const ENGINE_SPEED = 20;
export const COINS_PER_CORRECT = 10;
/** Số giây chờ khi sai liên tiếp lần 1, 2, 3 trở đi. */
export const WRONG_WAIT = [5, 8, 12];

export const TEAMS = [
  { name: "Đội Đỏ", color: "#e5484d" },
  { name: "Đội Xanh Dương", color: "#3b8eea" },
  { name: "Đội Vàng", color: "#f2b92c" },
  { name: "Đội Xanh Lá", color: "#46a758" },
];
export const SOLO_COLORS = ["#e5484d", "#3b8eea", "#f2b92c", "#46a758", "#c65bcf", "#f07c33", "#26b5a6", "#8a6cf0"];

export type ItemId = "engine" | "treads" | "rocket" | "mud" | "mine" | "shield" | "repair";
export type Item = {
  name: string;
  group: "Nâng cấp" | "Dùng một lần" | "Tấn công" | "Phòng thủ";
  desc: string;
  /** Giá gốc. Đồ nâng cấp là giá trên mỗi thành viên, cả đội cùng góp. */
  price: number;
  /** Đồ nâng cấp: giá tăng thêm mỗi cấp. */
  step?: number;
  max?: number;
  /** Thời gian hồi của cả đội (giây). */
  cooldown: number;
};
export const ITEMS: Record<ItemId, Item> = {
  engine: { name: "Động cơ", group: "Nâng cấp", desc: "Cộng 20 km/h, giữ suốt trận", price: 40, step: 15, cooldown: 0 },
  treads: { name: "Bánh xích xịn", group: "Nâng cấp", desc: "Dính bùn, dính mìn thì hồi nhanh hơn", price: 25, step: 10, max: 3, cooldown: 0 },
  rocket: { name: "Tên lửa đẩy", group: "Dùng một lần", desc: "Cộng 100 km/h trong 20 giây", price: 40, cooldown: 45 },
  mud: { name: "Bắn bùn", group: "Tấn công", desc: "Một xe chậm còn một nửa trong 12 giây", price: 50, cooldown: 25 },
  mine: { name: "Bãi mìn", group: "Tấn công", desc: "Thả sau xe, xe nào chạy qua bị khựng lại", price: 50, cooldown: 25 },
  shield: { name: "Khiên", group: "Phòng thủ", desc: "Chặn một đòn tấn công", price: 35, cooldown: 20 },
  repair: { name: "Bộ sửa chữa", group: "Phòng thủ", desc: "Gỡ ngay bùn hoặc mìn", price: 20, cooldown: 10 },
};

export const ROCKET = { secs: 20, speed: 100 };
export const MUD = { secs: 12, mult: 0.5 };
export const MINE = { secs: 6, mult: 0.1 };
export const TREADS_CUT = 0.2; // mỗi cấp bánh xích giảm 20% thời gian bị chậm
export const IMMUNE_SECS = 8; // miễn đòn sau khi hết hiệu ứng xấu
export const LAST_PLACE_BONUS = 1.3; // xe đang cuối: vật phẩm kéo dài hơn 30%

export type RouteId = "highway" | "canyon" | "city";
export type Outcome = "fast" | "sand" | "supply" | "calm";
export const ROUTES: Record<RouteId, { name: string; hint: string; odds: Record<Outcome, number> }> = {
  highway: { name: "Đường cao tốc đổ nát", hint: "Rộng thênh thang, nhưng lỗ chỗ hố bom", odds: { fast: 0.5, supply: 0.25, sand: 0.25, calm: 0 } },
  canyon: { name: "Hẻm núi đầy cát", hint: "Gió hú rất to, có thứ gì lấp lánh bên trong", odds: { supply: 0.45, sand: 0.4, fast: 0.15, calm: 0 } },
  city: { name: "Thành phố bỏ hoang", hint: "Im ắng lạ thường, nhiều nhà kho còn khóa", odds: { supply: 0.5, calm: 0.25, sand: 0.25, fast: 0 } },
};
export const FORK = { vote: 12, branch: 30, fastMult: 1.3, sandMult: 0.7, supplyCoins: 15 };
export const STORM = { maxSecs: 300, share: 0.3, minDrag: 0.6, shieldSecs: 25 };
