import { Schema, model, Types } from "mongoose";

export type GameMode = "sprint40" | "endless" | "versus";
export type EndReason = "completed" | "topout" | "quit";

export interface Stats {
  score: number;
  lines: number;
  timeMs: number;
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
  seed: number; // sequence of tetriminos
}

const statsSchema = new Schema<Stats>(
  {
    score: { type: Number, default: 0 },
    lines: { type: Number, default: 0 },
    timeMs: { type: Number, default: 0 },
  },
  {
    _id: false,
  },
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
    mode: {
      type: String,
      enum: ["sprint40", "endless", "versus"],
      required: true,
    },
    endReason: {
      type: String,
      enum: ["completed", "topout", "quit"],
      required: true,
    },
    players: { type: [playerSchema], required: true },
    seed: { type: Number, required: true },
  },
  { timestamps: true },
);

// `unique` prevents duplicate human-vs-human games
// `sparse` is here so that solo/CPU games (no matchId) are exempt
gameSchema.index({ matchId: 1 }, { unique: true, sparse: true });

// Speed up some common queries later with these indexes
gameSchema.index({ "players.userId": 1, createdAt: -1 }); // user history
gameSchema.index({ mode: 1, "players.stats.timeMs": 1 }); // sprint40
gameSchema.index({ mode: 1, "players.stats.score": -1 }); //endless

export const Game = model<IGame>("Game", gameSchema);
