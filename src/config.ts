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

// ---- Trò 2: Câu cá ----
export type Game = "race" | "fish";
export type Rarity = "common" | "rare" | "legend" | "junk";
export type FishId = "ro" | "chep" | "tre" | "loc" | "noc" | "koi" | "dien" | "rong" | "may" | "giay";
/** Giá bán từng loại. Tên và độ hiếm phải khớp với hình trong web/src/brand/lake.ts (có test). */
export const FISH: Record<FishId, { name: string; rarity: Rarity; price: number }> = {
  ro: { name: "Cá rô", rarity: "common", price: 8 },
  chep: { name: "Cá chép", rarity: "common", price: 10 },
  tre: { name: "Cá trê", rarity: "common", price: 12 },
  loc: { name: "Cá lóc", rarity: "common", price: 14 },
  noc: { name: "Cá nóc", rarity: "rare", price: 22 },
  koi: { name: "Cá koi", rarity: "rare", price: 26 },
  dien: { name: "Lươn điện", rarity: "rare", price: 30 },
  may: { name: "Cá máy", rarity: "legend", price: 50 },
  rong: { name: "Cá rồng vàng", rarity: "legend", price: 60 },
  giay: { name: "Giày rách", rarity: "junk", price: 2 },
};
export type Odds = Record<Rarity, number>;
/** Ba cần câu. Tỉ lệ tính theo phần trăm, mỗi cần cộng lại đủ 100. price là giá để lên cần đó. */
export const RODS: { name: string; price: number; odds: Odds }[] = [
  { name: "Cần gỗ", price: 0, odds: { junk: 12, common: 70, rare: 16, legend: 2 } },
  { name: "Cần ống nước", price: 50, odds: { junk: 8, common: 57, rare: 28, legend: 7 } },
  { name: "Cần vàng", price: 100, odds: { junk: 5, common: 41, rare: 40, legend: 14 } },
];
/** Trận ngắn thì cần và xô rẻ hơn, để kịp hoàn vốn. Trận từ 10 phút trở lên giữ nguyên giá. */
export const SHORT_SALE: Record<number, number> = { 5: 0.5 };
/** Mỗi cấp xô cá bán được thêm 15%. */
export const BUCKET = { max: 3, price: 40, step: 30, bonus: 0.15 };
export type BaitId = "worm" | "shrimp" | "glow";
export const BAIT_CASTS = 5;
/** Mồi chuyển `pts` phần trăm từ cá thường sang bậc `to`; noJunk thì không vớt nhầm giày. */
export const BAITS: Record<BaitId, { name: string; price: number; to: "rare" | "legend"; pts: number; noJunk: boolean; desc: string }> = {
  worm: { name: "Mồi giun", price: 6, to: "rare", pts: 5, noJunk: true, desc: `Không vớt nhầm giày trong ${BAIT_CASTS} lần thả cần` },
  shrimp: { name: "Mồi tôm", price: 11, to: "rare", pts: 20, noJunk: false, desc: `Thêm 20% cá hiếm trong ${BAIT_CASTS} lần thả cần` },
  glow: { name: "Mồi phát sáng", price: 16, to: "legend", pts: 10, noJunk: false, desc: `Thêm 10% cá huyền thoại trong ${BAIT_CASTS} lần thả cần` },
};
/** Chỉ có khi chơi theo đội: ném lưới rối vào một đội, `hits` bạn ngẫu nhiên phải gỡ dây. */
export const TANGLE = { name: "Làm rối dây", price: 20, secs: 6, hits: 3, cooldown: 25, immune: 25 };
/** Nhóm cuối bảng (phần tư dưới) không vớt nhầm giày, sau giây thứ 60. */
export const LUCKY = { share: 0.25, after: 60, minPlayers: 4 };
