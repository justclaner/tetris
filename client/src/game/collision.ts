import type { BoardConfig } from "./constants";
import { getOccupiedCoordinatesForPiece, type Piece } from "./pieces";

import type { Vector2 } from "../utils/types";

const key = ({ x, y }: Vector2): string => `${x},${y}`;

const borderCache = new Map<string, ReadonlySet<string>>();

// Floor and side walls (no ceiling)
const getBorderKeys = ({ width, height }: BoardConfig): ReadonlySet<string> => {
  const cacheKey = `${width}x${height}`;
  const cached = borderCache.get(cacheKey);
  if (cached) return cached;

  const keys = new Set<string>();
  for (let x = -0.5; x <= width + 0.5; x++) {
    keys.add(key({ x, y: -0.5 }));
  }
  // 6 higher than height for sanity check
  for (let y = 0.5; y <= height + 6.5; y++) {
    keys.add(key({ x: -0.5, y }));
    keys.add(key({ x: width + 0.5, y }));
  }
  borderCache.set(cacheKey, keys);
  return keys;
};

export const wouldOccupy = (
  piece: Piece,
  currentlyOccupied: Vector2[],
  config: BoardConfig,
): boolean => {
  const border = getBorderKeys(config);
  const occupied = new Set(currentlyOccupied.map(key));
  return getOccupiedCoordinatesForPiece(piece).some((c) => {
    const k = key(c);
    return border.has(k) || occupied.has(k);
  });
};

export const isCellBlocked = (
  cell: Vector2,
  currentlyOccupied: Vector2[],
  config: BoardConfig,
): boolean => {
  return (
    getBorderKeys(config).has(key(cell)) ||
    currentlyOccupied.some((o) => o.x === cell.x && o.y === cell.y)
  );
};
