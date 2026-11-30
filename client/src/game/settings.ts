import {
  DEFAULT_BOARD_CONFIG,
  MAX_BOARD_SIZE,
  MIN_BOARD_SIZE,
  type BoardConfig,
  type GameMode,
} from "./constants";

// Adding "versus" in the future
export const PLAYABLE_MODES: readonly GameMode[] = ["sprint40", "endless"];

export interface GameSettings {
  mode: GameMode;
  board: BoardConfig;
}

// Returns null for anything that is not an integer within the allowed range
export const parseBoardDimension = (value: string | null): number | null => {
  if (value === null || value.trim() === "") {
    return null;
  }

  const parsed = Number(value);
  if (
    !Number.isInteger(parsed) ||
    parsed < MIN_BOARD_SIZE ||
    parsed > MAX_BOARD_SIZE
  ) {
    return null;
  }

  return parsed;
};

export const buildGameSearchParams = ({
  mode,
  board,
}: GameSettings): string => {
  return new URLSearchParams({
    mode,
    width: String(board.width),
    height: String(board.height),
  }).toString();
};

export const parseGameSettings = (params: URLSearchParams): GameSettings => {
  const modeParam = params.get("mode");
  const mode =
    PLAYABLE_MODES.find((candidate) => candidate === modeParam) ?? "endless";

  return {
    mode,
    board: {
      width:
        parseBoardDimension(params.get("width")) ?? DEFAULT_BOARD_CONFIG.width,
      height:
        parseBoardDimension(params.get("height")) ??
        DEFAULT_BOARD_CONFIG.height,
    },
  };
};
