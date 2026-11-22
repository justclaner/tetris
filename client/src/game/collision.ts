import { BOARD_WIDTH, VISIBLE_HEIGHT } from "./constants";
import type { Vector2 } from "../utils/types";
import { type Piece, getOccupiedCoordinatesForPiece } from "./pieces";

// Converts coordinates to a key
const key = ({ x, y }: Vector2): string => `${x},${y}`;

// Floor and side walls (no ceiling)
const BORDER_KEYS: ReadonlySet<string> = (() => {
  const keys = new Set<string>();
  for (let x = -0.5; x <= BOARD_WIDTH + 0.5; x++) {
    keys.add(key({ x, y: -0.5 }));
  }
  // 6 higher than VISIBLE_HEIGHT for sanity check
  for (let y = 0.5; y <= VISIBLE_HEIGHT + 6.5; y++) {
    keys.add(key({ x: -0.5, y }));
    keys.add(key({ x: BOARD_WIDTH + 0.5, y }));
  }
  return keys;
})();

export const wouldOccupy = (
  piece: Piece,
  currentlyOccupied: Vector2[],
): boolean => {
  const occupied = new Set(currentlyOccupied.map(key));
  return getOccupiedCoordinatesForPiece(piece).some((c) => {
    const k = key(c);
    return BORDER_KEYS.has(k) || occupied.has(k);
  });
};

export const isCellBlocked = (
  cell: Vector2,
  currentlyOccupied: Vector2[],
): boolean =>
  BORDER_KEYS.has(key(cell)) ||
  currentlyOccupied.some(
    (occupied) => occupied.x === cell.x && occupied.y === cell.y,
  );
