import type { RouteId } from "./config";
import type { AnswerResult, GameEvent, Mode } from "./engine";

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
export type World = {
  t: "tick"; phase: "lobby" | "running" | "ended"; paused: boolean; mode: Mode;
  left: number; track: number; fork: ForkView | null; storm: number | null; ev: GameEvent[];
};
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
export type HostTick = World & {
  pin: string; minutes: number;
  cars: { name: string; color: string; dist: number; rank: number }[];
  players: { id: string; name: string; team: string; color: string; online: boolean; ok: number; bad: number; earned: number; rank: number }[];
  hard: { qi: number; ok: number; total: number }[];
};
export type ServerMsg =
  | StudentTick | ScreenTick | HostTick
  | { t: "you"; code: string; name: string }
  | { t: "q"; n: number; text: string; opts: string[] }
  | ({ t: "result"; n: number } & AnswerResult)
  | { t: "toast"; ok: boolean; text: string; item?: string }
  | { t: "bye"; text: string; retry: boolean };

export type Report = {
  mode: Mode; minutes: number; playedSecs: number;
  teams: { name: string; dist: number; rank: number }[];
  players: { id: string; name: string; team: string; ok: number; bad: number; earned: number; rank: number; log: [number, 0 | 1][] }[];
  questions: { text: string; answer: string }[];
};
