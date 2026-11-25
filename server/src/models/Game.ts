import { Schema, model, Types } from "mongoose";

export const GAME_MODES = ["sprint40", "endless", "versus"] as const;
export const END_REASONS = ["completed", "topout", "quit"] as const;
export type GameMode = (typeof GAME_MODES)[number];
export type EndReason = (typeof END_REASONS)[number];

export const SPRINT_LINES = 40;
export const MIN_BOARD_SIZE = 4;
export const MAX_BOARD_SIZE = 40;

export interface BoardConfig {
  width: number;
  height: number;
}

export const DEFAULT_BOARD_CONFIG: BoardConfig = { width: 10, height: 20 };

export interface Stats {
  score: number;
  lines: number;
  timeMs: number;
  pieces: number;
}

export interface Player {
  kind: "user" | "cpu";
  userId?: Types.ObjectId;
  cpuLevel?: number; // only if kind === "cpu"
  won?: boolean; // only for versus mode
  stats: Stats;
}

export interface IGame {
  matchId?: string; // only set for human-vs-human games
  mode: GameMode;
  endReason: EndReason;
  players: Player[];
  seed: number; // sequence of tetrominos
  boardConfig: BoardConfig; // seed + boardConfig reproduce the piece sequence and playfield
}

const statsSchema = new Schema<Stats>(
  {
    score: { type: Number, default: 0 },
    lines: { type: Number, default: 0 },
    timeMs: { type: Number, default: 0 },
    pieces: { type: Number, default: 0 },
  },
  { _id: false },
);

const boardDimensionValidator = {
  validator: Number.isInteger,
  message: "Board dimensions must be integers",
};

const boardConfigSchema = new Schema<BoardConfig>(
  {
    width: {
      type: Number,
      default: DEFAULT_BOARD_CONFIG.width,
      min: MIN_BOARD_SIZE,
      max: MAX_BOARD_SIZE,
      validate: boardDimensionValidator,
    },
    height: {
      type: Number,
      default: DEFAULT_BOARD_CONFIG.height,
      min: MIN_BOARD_SIZE,
      max: MAX_BOARD_SIZE,
      validate: boardDimensionValidator,
    },
  },
  { _id: false },
);

const playerSchema = new Schema<Player>(
  {
    kind: { type: String, enum: ["user", "cpu"], required: true },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: function (this: Player) {
        return this.kind === "user";
      },
    },
    cpuLevel: {
      type: Number,
      min: 1,
      max: 10,
      required: function (this: Player) {
        return this.kind === "cpu";
      },
    },
    won: Boolean,
    stats: { type: statsSchema, required: true },
  },
  { _id: false },
);

const gameSchema = new Schema<IGame>(
  {
    matchId: { type: String },
    mode: { type: String, enum: GAME_MODES, required: true },
    endReason: { type: String, enum: END_REASONS, required: true },
    players: { type: [playerSchema], required: true },
    seed: { type: Number, required: true },
    boardConfig: {
      type: boardConfigSchema,
      default: () => ({ ...DEFAULT_BOARD_CONFIG }),
    },
  },
  { timestamps: true },
);

// `unique` prevents duplicate human-vs-human games
// `sparse` is here so that solo/CPU games (no matchId) are exempt
gameSchema.index({ matchId: 1 }, { unique: true, sparse: true });

// User history
gameSchema.index({ "players.userId": 1, createdAt: -1 });

// Leaderboards are per board size: sprint40 by fastest time, endless by highest score
gameSchema.index({
  mode: 1,
  endReason: 1,
  "boardConfig.width": 1,
  "boardConfig.height": 1,
  "players.stats.timeMs": 1,
});
gameSchema.index({
  mode: 1,
  "boardConfig.width": 1,
  "boardConfig.height": 1,
  "players.stats.score": -1,
});

export const Game = model<IGame>("Game", gameSchema);
