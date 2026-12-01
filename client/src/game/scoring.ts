import { PieceType, type Board, type Piece } from "./pieces";

import { isCellBlocked } from "./collision";

const LINE_SCORES = [0, 100, 300, 500, 800];
const TSPIN_SCORES = [400, 800, 1200, 1600]; // 0-3 lines

export const isTSpin = (board: Board, piece: Piece): boolean => {
  if (piece.pieceType !== PieceType.T || !board.lastActionWasRotation) {
    return false;
  }
  const occ = board.blocks.map((b) => b.coordinates);
  const { x, y } = piece.coordinates; // T's axis is its center cell
  const corners: [number, number][] = [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ];
  return (
    corners.filter(([dx, dy]) =>
      isCellBlocked({ x: x + dx, y: y + dy }, occ, board.config),
    ).length >= 3
  );
};

export const applyScore = (
  board: Board,
  cleared: number,
  tSpin: boolean,
): void => {
  const base = tSpin ? TSPIN_SCORES[cleared] : LINE_SCORES[cleared];
  const difficult = cleared === 4 || (tSpin && cleared > 0);

  let gained = base * board.stats.level;

  if (difficult && board.stats.backToBack) {
    gained = Math.floor(gained * 1.5);
  }

  if (cleared > 0) {
    board.stats.backToBack = difficult;
    board.stats.combo++;
    gained += 50 * Math.max(board.stats.combo, 0) * board.stats.level;
  } else {
    board.stats.combo = -1;
  }

  board.stats.score += gained;
  board.stats.lines += cleared;
  board.stats.level = Math.floor(board.stats.lines / 10) + 1;
};
