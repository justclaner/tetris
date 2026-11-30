export interface BoardConfig {
  width: number;
  height: number;
}

export interface HandlingConfig {
  dasMs: number; // how long a direction must be held before auto-shift starts
  arrMs: number; // time between auto-shift steps, 0 = slide instantly to the wall
  softDropFactor: number; // gravity multiplier while soft dropping, Infinity = instant
}

export const DEFAULT_BOARD_CONFIG: BoardConfig = { width: 10, height: 20 };
export const DEFAULT_HANDLING_CONFIG: HandlingConfig = {
  dasMs: 120,
  arrMs: 0,
  softDropFactor: Infinity, // divides gravityIntervalMs() output
};

export const QUEUE_SIZE = 5;
export const LOCK_DELAY_MS = 500;
export const MAX_LOCK_RESETS = 15;

export const MIN_BOARD_SIZE = 4;
export const MAX_BOARD_SIZE = 40;

export type GameMode = "sprint40" | "endless" | "versus";
export type EndReason = "completed" | "topout" | "quit";
export const SPRINT_LINES = 40;
