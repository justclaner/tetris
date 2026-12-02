import { Request, Response } from "express";
import { type QueryFilter, Types } from "mongoose";

import {
  BoardConfig,
  DEFAULT_BOARD_CONFIG,
  END_REASONS,
  Game,
  GAME_MODES,
  GameMode,
  IGame,
  MAX_BOARD_SIZE,
  MIN_BOARD_SIZE,
  Player,
  SPRINT_LINES,
  Stats,
} from "../models/Game";
import { User } from "../models/User";

import { sendError } from "../utils/errors";
import { AuthRequest } from "../utils/types";

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === "object" && value !== null && !Array.isArray(value);
};

const isNonNegativeNumber = (value: unknown): value is number => {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
};

const isBoardDimension = (value: unknown): value is number => {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= MIN_BOARD_SIZE &&
    value <= MAX_BOARD_SIZE
  );
};

// Returns null if not in the right format. `pieces` is optional for older clients.
const parseStats = (value: unknown): Stats | null => {
  if (!isRecord(value)) {
    return null;
  }
  const { score, lines, timeMs } = value;
  const pieces = value.pieces ?? 0;
  if (
    !isNonNegativeNumber(score) ||
    !isNonNegativeNumber(lines) ||
    !isNonNegativeNumber(timeMs) ||
    !isNonNegativeNumber(pieces)
  ) {
    return null;
  }
  return { score, lines, timeMs, pieces };
};

// Returns null if not in the right format, the default board if omitted
const parseBoardConfig = (value: unknown): BoardConfig | null => {
  if (value === undefined) {
    return { ...DEFAULT_BOARD_CONFIG };
  }
  if (!isRecord(value)) {
    return null;
  }
  const { width, height } = value;
  if (!isBoardDimension(width) || !isBoardDimension(height)) {
    return null;
  }
  return { width, height };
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
        const user = await User.findOne({ username }).select("_id");
        if (!user) {
          res.set("X-Total-Count", "0");
          return res.status(200).json([]);
        }
        filter["players.userId"] = user._id;
      }

      if (mode) {
        const validMode: GameMode | undefined = GAME_MODES.find(
          (candidate) => candidate === mode,
        );
        if (!validMode) {
          return res.status(400).json({ error: "Invalid 'mode'" });
        }
        filter.mode = validMode;
      }

      if (seed) {
        const seedNumber = Number(seed);
        if (!Number.isInteger(seedNumber)) {
          return res.status(400).json({ error: "Invalid 'seed' (integer)" });
        }
        filter.seed = seedNumber;
      }
    }

    const pageNumber = Math.max(1, parseInt(page, 10));
    const limit = Math.max(1, parseInt(perPage, 10));
    const offset = (pageNumber - 1) * limit;

    const [games, total] = await Promise.all([
      Game.find(filter)
        .sort({ createdAt: -1 })
        .skip(offset)
        .limit(limit)
        .exec(),
      Game.countDocuments(filter),
    ]);

    res.set("X-Total-Count", String(total));
    return res.status(200).json(games);
  } catch (error: unknown) {
    return sendError(res, error);
  }
};

interface CreateGameBody {
  mode?: unknown;
  endReason?: unknown;
  seed?: unknown;
  boardConfig?: unknown;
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
  const mode = GAME_MODES.find((candidate) => candidate === body.mode);
  if (!mode) {
    return res
      .status(400)
      .json({ error: "Missing or invalid body field 'mode'" });
  }

  const endReason = END_REASONS.find(
    (candidate) => candidate === body.endReason,
  );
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

  const boardConfig = parseBoardConfig(body.boardConfig);
  if (!boardConfig) {
    return res.status(400).json({
      error: `Invalid body field 'boardConfig' (integer width and height, ${MIN_BOARD_SIZE}-${MAX_BOARD_SIZE})`,
    });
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

  const rawCpuOpponents = body.cpuOpponents ?? [];
  if (!Array.isArray(rawCpuOpponents)) {
    return res.status(400).json({ error: "'cpuOpponents' must be an array" });
  }

  // Create the cpu Player objects if relevant
  const cpuPlayers: Player[] = [];
  for (const rawCpu of rawCpuOpponents) {
    const cpuStats = isRecord(rawCpu) ? parseStats(rawCpu.stats) : null;
    const cpuLevel = isRecord(rawCpu) ? rawCpu.cpuLevel : undefined;
    if (
      !cpuStats ||
      typeof cpuLevel !== "number" ||
      !Number.isInteger(cpuLevel)
    ) {
      return res.status(400).json({ error: "Invalid 'cpuOpponents' entry" });
    }
    cpuPlayers.push({ kind: "cpu", cpuLevel, stats: cpuStats });
  }

  // Validation for mode-specific rules
  const hasCpuOpponents = cpuPlayers.length > 0;
  const hasMatchId = matchId !== undefined;

  if (mode !== "versus" && (hasCpuOpponents || hasMatchId)) {
    return res.status(400).json({ error: "Only versus games have opponents" });
  }
  if (mode === "versus" && hasCpuOpponents === hasMatchId) {
    return res
      .status(400)
      .json({ error: "Versus needs either `cpuOpponents` or a `matchId`" });
  }
  if (mode === "endless" && endReason === "completed") {
    return res.status(400).json({ error: "Endless games cannot be completed" });
  }
  if (
    mode === "sprint40" &&
    endReason === "completed" &&
    stats.lines < SPRINT_LINES
  ) {
    return res
      .status(400)
      .json({ error: `A completed sprint needs ${SPRINT_LINES} lines` });
  }

  // currentPlayer is the player for which their client sent this request
  const currentPlayer: Player = {
    kind: "user",
    userId: new Types.ObjectId(userId),
    won: mode === "versus" ? body.won === true : undefined,
    stats,
  };

  try {
    // Human vs human -> merge into the shared game (matchId should be the same)
    if (matchId !== undefined) {
      const game = await Game.findOneAndUpdate(
        { matchId, "players.userId": { $ne: currentPlayer.userId } },
        {
          $setOnInsert: { mode, endReason, seed, boardConfig },
          $push: { players: currentPlayer },
        },
        { upsert: true, new: true },
      );
      return res.status(201).json(game);
    }

    // Solo (sprint40, endless) or vs CPU -> always a new game
    const game = await Game.create({
      mode,
      endReason,
      seed,
      boardConfig,
      players: [currentPlayer, ...cpuPlayers],
    });
    return res.status(201).json(game);
  } catch (error: unknown) {
    return sendError(res, error, "You already submitted this match");
  }
};

export const deleteGame = async (
  req: AuthRequest<{ gameId: string }>,
  res: Response,
) => {
  const userId = req.userId;
  if (!userId) {
    return res.status(401).json({ error: "Not authenticated!" });
  }

  try {
    // Only players in a game may delete it. (For human-vs-human games this
    // removes the opponent's record too; consider $pull-ing the player instead.)
    const result = await Game.deleteOne({
      _id: req.params.gameId,
      "players.userId": new Types.ObjectId(userId),
    });
    if (result.deletedCount === 0) {
      return res.status(404).json({ error: "Game not found" });
    }
    return res.status(200).json(result);
  } catch (error: unknown) {
    return sendError(res, error);
  }
};
