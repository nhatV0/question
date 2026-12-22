import type { FishId, Game, RouteId } from "./config";
import type { GameEvent, Mode } from "./engine";
import type { CatchResult, Fisher } from "./fish";

/** Trình duyệt → máy chủ */
export type ClientMsg =
  | { t: "hello"; role: "student"; name?: string; code?: string }
  | { t: "hello"; role: "host"; token: string }
  | { t: "hello"; role: "screen" }
  | { t: "next" }
  | { t: "answer"; n: number; choice: number }
  | { t: "buy"; item: string; target?: number }
  | { t: "vote"; choice: number }
  | { t: "host"; do: "start" | "pause" | "resume" | "end" }
  | { t: "kick"; id: string };

export type CarView = {
  id: number; name: string; color: string; dist: number; speed: number;
  engine: number; treads: number; slow: "mud" | "mine" | null; boost: boolean; shield: boolean; immune: boolean;
  route: RouteId | null; inStorm: boolean; stormShield: boolean;
};
export type ForkView = { opts: { name: string; hint: string }[]; left: number; resolved: boolean };
/** Phần chung của mọi trò. */
export type BaseWorld = {
  t: "tick"; game: Game; phase: "lobby" | "running" | "ended"; paused: boolean; mode: Mode; left: number; ev: GameEvent[];
};
export type World = BaseWorld & { game: "race"; track: number; fork: ForkView | null; storm: number | null };
export type StudentTick = World & {
  me: { coins: number; earned: number; ok: number; bad: number; rank: number; of: number };
  car: CarView & { rank: number; members: number; prices: Record<string, number>; fund: Record<string, number>; ready: Record<string, number>; streak: number; need: number; last: boolean };
  /** Các xe có thể nhắm bắn. */
  rivals: (CarView & { rank: number })[];
};
export type ScreenTick = World & {
  pin: string; count: number; names: string[];
  cars: (CarView & { rank: number; members: number })[];
  mines: { id: number; pos: number }[];
  top: { name: string; score: number; color: string; rank: number }[];
};
export type FishTick = BaseWorld & {
  game: "fish";
  me: StudentTick["me"] & Pick<Fisher, "color" | "rod" | "bucket" | "bait" | "caught"> & { tangled: number; lucky: boolean; prices: { rod: number | null; bucket: number | null } };
  team: { id: number; name: string; rank: number; of: number; score: number; ready: number } | null;
  foes: { id: number; name: string; color: string; rank: number; score: number }[];
};
export type FishScreenTick = BaseWorld & {
  game: "fish"; pin: string; count: number; names: string[];
  boats: { name: string; color: string; rank: number; score: number; rod: number }[];
  top: ScreenTick["top"]; splash: FishId[];
};
export type HostTick = BaseWorld & {
  pin: string; minutes: number;
  /** Đội, hoặc 5 em dẫn đầu. score là km ở trò 1, là xu ở trò 2. */
  standings: { name: string; color: string; score: number; rank: number }[];
  players: { id: string; name: string; team: string; color: string; online: boolean; ok: number; bad: number; coins: number; earned: number; rank: number }[];
  hard: { qi: number; ok: number; total: number }[];
};
export type ServerMsg =
  | StudentTick | ScreenTick | FishTick | FishScreenTick | HostTick
  | { t: "you"; code: string; name: string }
  | { t: "q"; n: number; text: string; opts: string[] }
  | ({ t: "result"; n: number } & CatchResult)
  | { t: "toast"; ok: boolean; text: string; item?: string }
  | { t: "bye"; text: string; retry: boolean };

export type Report = {
  game: Game; mode: Mode; minutes: number; playedSecs: number;
  /** score là km ở trò 1, là xu trung bình mỗi bạn ở trò 2. */
  teams: { name: string; score: number; rank: number }[];
  players: { id: string; name: string; team: string; ok: number; bad: number; coins: number; earned: number; rank: number; log: [number, 0 | 1][] }[];
  questions: { text: string; answer: string }[];
};
