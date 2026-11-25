import axios from "axios";
import { BASE_SERVER_URL } from "../utils/config";
import type { BoardConfig, EndReason, GameMode } from "../game/constants";
import { getEndReason } from "../game/engine";
import type { Board } from "../game/pieces";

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
