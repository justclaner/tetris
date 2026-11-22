import type { Board, Piece } from "./pieces";
import { isCellBlocked } from "./pieces";

const LINE_SCORES = [0, 100, 300, 500, 800];
const TSPIN_SCORES = [400, 800, 1200, 1600]; // 0-3 lines

export const isTSpin = (board: Board, piece: Piece): boolean => {
  if (piece.pieceType !== "T" || !board.lastActionWasRotation) return false;
  const occ = board.blocks.map((b) => b.coordinates);
  const { x, y } = piece.coordinates; // T's axis is its center cell
  const corners = [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ];
  return (
    corners.filter(([dx, dy]) => isCellBlocked({ x: x + dx, y: y + dy }, occ))
      .length >= 3
  );
};

export const applyScore = (
  board: Board,
  cleared: number,
  tSpin: boolean,
): void => {
  const base = tSpin ? TSPIN_SCORES[cleared] : LINE_SCORES[cleared];
  const difficult = cleared === 4 || (tSpin && cleared > 0);

  let gained = base * board.level;

  if (difficult && board.backToBack) {
    gained = Math.floor(gained * 1.5);
  }

  if (cleared > 0) {
    board.backToBack = difficult;
    board.combo++;
    gained += 50 * Math.max(board.combo, 0) * board.level;
  } else {
    board.combo = -1;
  }

  board.score += gained;
  board.lines += cleared;
  board.level = Math.floor(board.lines / 10) + 1;
};
