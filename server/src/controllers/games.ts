import { Request, Response } from "express";
import { Error as MongooseError, Types } from "mongoose";
import {
  IGame,
  Game,
  GameMode,
  EndReason,
  Player,
  Stats,
} from "../models/Game";
import type { QueryFilter } from "mongoose";
import { AuthRequest } from "../utils/types";
import { User } from "../models/User";

const MODES: readonly GameMode[] = ["sprint40", "endless", "versus"];
const END_REASONS: readonly EndReason[] = ["completed", "topout", "quit"];

const isRecord = (obj: unknown): obj is Record<string, unknown> => {
  return typeof obj === "object" && obj !== null && !Array.isArray(obj);
};

const isNum = (obj: unknown): obj is number => {
  return typeof obj === "number" && Number.isFinite(obj) && obj >= 0;
};

// Returns null if not in the right format
const parseStats = (obj: unknown): Stats | null => {
  if (!isRecord(obj)) {
    return null;
  }
  const { score, lines, timeMs } = obj;
  if (!isNum(score) || !isNum(lines) || !isNum(timeMs)) {
    return null;
  }
  return { score, lines, timeMs };
};

interface GetGamesQuery {
  id?: string;
  username?: string;
  mode?: string;
  seed?: string;
  page?: string;
  perPage?: string;
}

export const getGames = async (
  req: Request<{}, any, any, GetGamesQuery>,
  res: Response,
) => {
  const { id, username, mode, seed, page = "1", perPage = "50" } = req.query;
  try {
    const filter: QueryFilter<IGame> = {};

    if (id) {
      filter._id = id;
    } else {
      if (username) {
        const user = await User.findOne({ username: username }).select("_id");
        if (!user) {
          return res.status(200).json([]);
        }
        filter["players.userId"] = user._id;
      }

      let validMode: GameMode | undefined;
      if (mode) {
        validMode = MODES.find((m) => m === mode);
        if (!validMode) {
          return res.status(400).json({ error: "Invalid 'mode'" });
        }
        filter.mode = validMode;
      }

      if (seed) {
        const seedNum = Number(seed);
        if (!Number.isInteger(seedNum)) {
          return res.status(400).json({ error: "Invalid 'seed' (integer)  " });
        }
        filter.seed = seedNum;
      }
    }

    const pageNum = Math.max(1, parseInt(page, 10));
    const limit = Math.max(1, parseInt(perPage, 10));
    const offset = (pageNum - 1) * limit;

    const games = await Game.find(filter)
      .sort({ createdAt: -1 })
      .skip(offset)
      .limit(limit)
      .exec();

    return res.status(200).json(games);
  } catch (err: unknown) {
    if (err instanceof Error && "code" in err && err.code === 11000) {
      return res
        .status(409)
        .json({ error: "You already submitted this match" });
    }
    if (err instanceof MongooseError) {
      return res.status(400).json({ error: err.message });
    }
    if (err instanceof Error) {
      return res.status(500).json({ error: err.message });
    }
    return res.status(500).json({ error: "Unknown error" });
  }
};

interface CreateGameBody {
  mode?: unknown;
  endReason?: unknown;
  seed?: unknown;
  won?: unknown;
  stats?: unknown;
  matchId?: unknown;
  cpuOpponents?: unknown;
}
export const createGame = async (
  req: AuthRequest<{}, any, CreateGameBody>,
  res: Response,
) => {
  const userId = req.userId;
  if (!userId) {
    return res.status(401).json({ error: "Not authenticated!" });
  }

  const body = req.body ?? {};

  // Validation for the request body
  // each result is stored so it is narrowed to a real type
  const mode = MODES.find((m) => m === body.mode);
  if (!mode) {
    return res
      .status(400)
      .json({ error: "Missing or invalid body field 'mode'" });
  }

  const endReason = END_REASONS.find((r) => r === body.endReason);
  if (!endReason) {
    return res
      .status(400)
      .json({ error: "Missing or invalid body field 'endReason'" });
  }

  const seed = body.seed;
  if (typeof seed !== "number" || !Number.isInteger(seed)) {
    return res
      .status(400)
      .json({ error: "Missing or invalid body field 'seed' (integer)" });
  }

  const stats = parseStats(body.stats);
  if (!stats) {
    return res
      .status(400)
      .json({ error: "Missing or invalid body field 'stats'" });
  }

  const matchId = body.matchId;
  if (
    matchId !== undefined &&
    (typeof matchId !== "string" || matchId.length < 8 || matchId.length > 64)
  ) {
    return res.status(400).json({ error: "Invalid body field 'matchId'" });
  }

  const rawCpus = body.cpuOpponents ?? [];
  if (!Array.isArray(rawCpus)) {
    return res.status(400).json({ error: "'cpuOpponents' must be an array" });
  }

  // Create the cpu Player objects if relevant
  const cpus: Player[] = [];
  for (const cpu of rawCpus) {
    const cpuStats = isRecord(cpu) ? parseStats(cpu.stats) : null;
    const level = isRecord(cpu) ? cpu.cpuLevel : undefined;
    if (!cpuStats || typeof level !== "number" || !Number.isInteger(level)) {
      return res.status(400).json({ error: "Invalid 'cpuOpponents' entry" });
    }
    cpus.push({ kind: "cpu", cpuLevel: level, stats: cpuStats });
  }

  // Validation for mode-specific rules
  if (mode !== "versus" && (cpus.length > 0 || matchId !== undefined)) {
    return res.status(400).json({ error: "Only versus games have opponents" });
  }
  if (mode === "versus" && cpus.length > 0 === (matchId !== undefined)) {
    return res
      .status(400)
      .json({ error: "Versus needs either `cpuOpponents` or a `matchId`" });
  }
  if (mode === "sprint40" && endReason === "completed" && stats.lines < 40) {
    return res.status(400).json({ error: "A completed sprint needs 40 lines" });
  }

  // me is the player for which their client sent this request
  const me: Player = {
    kind: "user",
    userId: new Types.ObjectId(userId),
    won: mode === "versus" ? body.won === true : undefined,
    stats,
  };

  try {
    // Human vs human -> merge into the shared game (matchId should be the same)
    if (matchId !== undefined) {
      const game = await Game.findOneAndUpdate(
        { matchId, "players.userId": { $ne: me.userId } },
        { $setOnInsert: { mode, endReason, seed }, $push: { players: me } },
        { upsert: true, new: true },
      );
      return res.status(201).json(game);
    }

    // Solo (sprint40, endless) or vs CPU -> always a new game
    const game = await Game.create({
      mode,
      endReason,
      seed,
      players: [me, ...cpus],
    });
    return res.status(201).json(game);
  } catch (err: unknown) {
    if (err instanceof Error && "code" in err && err.code === 11000) {
      return res
        .status(409)
        .json({ error: "You already submitted this match" });
    }
    if (err instanceof MongooseError) {
      return res.status(400).json({ error: err.message });
    }
    if (err instanceof Error) {
      return res.status(500).json({ error: err.message });
    }
    return res.status(500).json({ error: "Unknown error" });
  }
};

export const deleteGame = async (req: Request, res: Response) => {
  const { gameId } = req.params;
  try {
    const result = await Game.deleteOne({ _id: gameId });
    return res.status(200).json(result);
  } catch (err: unknown) {
    if (err instanceof Error && "code" in err && err.code === 11000) {
      return res
        .status(409)
        .json({ error: "You already submitted this match" });
    }
    if (err instanceof MongooseError) {
      return res.status(400).json({ error: err.message });
    }
    if (err instanceof Error) {
      return res.status(500).json({ error: err.message });
    }
    return res.status(500).json({ error: "Unknown error" });
  }
};
