import axios from "axios";
import { BASE_SERVER_URL } from "../utils/config";
import type { BoardConfig, EndReason, GameMode } from "../game/constants";
import { getEndReason } from "../game/engine";
import type { Board } from "../game/pieces";

/* ------------------ *
  Submitting a game
* ------------------- */
export interface GameSubmission {
  mode: GameMode;
  endReason: EndReason;
  seed: number;
  boardConfig: BoardConfig;
  stats: { score: number; lines: number; timeMs: number; pieces: number };
}

export interface SavedGame {
  _id: string;
}

// Call only once the board's status is "over"
export const buildGameSubmission = (board: Board): GameSubmission => ({
  mode: board.mode,
  endReason: getEndReason(board),
  seed: board.seed,
  boardConfig: board.config,
  stats: {
    score: board.stats.score,
    lines: board.stats.lines,
    timeMs: Math.round(board.stats.timeMs),
    pieces: board.stats.pieces,
  },
});

// The auth cookie is httpOnly: the browser attaches it, JS never sees the token
export const submitGame = async (
  submission: GameSubmission,
): Promise<SavedGame> => {
  const response = await axios.post<SavedGame>(
    `${BASE_SERVER_URL}/games/create`,
    submission,
    { withCredentials: true },
  );
  return response.data;
};

/* ------------------- *
  Seeing game history
* -------------------- */
export interface SavedGameStats {
  score: number;
  lines: number;
  timeMs: number;
  pieces: number;
}

export interface SavedGamePlayer {
  kind: "user" | "cpu";
  userId?: string;
  cpuLevel?: number;
  won?: boolean;
  stats: SavedGameStats;
}

export interface GameRecord {
  _id: string;
  mode: GameMode;
  endReason: EndReason;
  players: SavedGamePlayer[];
  seed: number;
  boardConfig: BoardConfig;
  createdAt: string;
}

export const GAMES_PER_PAGE = 20;

export interface FetchGamesOptions {
  username: string;
  page: number;
  mode?: GameMode;
}

export interface GamePage {
  games: GameRecord[];
  total: number; // all games matching the filters, not just this page
}

export const fetchGames = async ({
  username,
  page,
  mode,
}: FetchGamesOptions): Promise<GamePage> => {
  const response = await axios.get<GameRecord[]>(`${BASE_SERVER_URL}/games`, {
    params: { username, page, perPage: GAMES_PER_PAGE, mode },
  });

  const total = Number(response.headers["x-total-count"]);
  return {
    games: response.data,
    // Defaults to this page's size if the header is missing
    total: Number.isFinite(total) ? total : response.data.length,
  };
};
