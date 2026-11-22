import type { Vector2 } from "../utils/types";
import { getWallKickPosition } from "./srs";

// Color Scheme
export const PieceColor = {
  I: "#00FFFF",
  O: "#FFFF00",
  T: "#800080",
  S: "#00FF00",
  Z: "#FF0000",
  J: "#0000FF",
  L: "#FFA500",
} as const;
export type PieceColor = (typeof PieceColor)[keyof typeof PieceColor];

export const PieceType = {
  I: "I",
  O: "O",
  T: "T",
  J: "J",
  L: "L",
  S: "S",
  Z: "Z",
} as const;

export type PieceType = (typeof PieceType)[keyof typeof PieceType];

export interface Block {
  coordinates: Vector2;
  color: PieceColor;
}

export interface Board {
  seed: number;
  bag: Generator<PieceType, never, unknown>;
  blocks: Block[];
  currentPiece: Piece | null;
}

export interface Piece {
  pieceType: PieceType;
  box_dimensions: Vector2; // width (x), height (y) of the bounding box including all rotations
  rotation_state: number; // 0, 1, 2, 3 (counter-clockwise)
  coordinates: Vector2; // { x, y } coordinates of the axis of rotation on the board (0, 0) at bottom left
}

export const DEFAULT_PIECES: Record<PieceType, Piece> = {
  I: {
    pieceType: PieceType.I,
    box_dimensions: { x: 4, y: 4 },
    rotation_state: 0,
    coordinates: { x: 5, y: 20 },
  },
  O: {
    pieceType: PieceType.O,
    box_dimensions: { x: 2, y: 2 },
    rotation_state: 0,
    coordinates: { x: 5, y: 21 },
  },
  T: {
    pieceType: PieceType.T,
    box_dimensions: { x: 3, y: 3 },
    rotation_state: 0,
    coordinates: { x: 4.5, y: 20.5 },
  },
  J: {
    pieceType: PieceType.J,
    box_dimensions: { x: 3, y: 3 },
    rotation_state: 0,
    coordinates: { x: 4.5, y: 20.5 },
  },
  L: {
    pieceType: PieceType.L,
    box_dimensions: { x: 3, y: 3 },
    rotation_state: 0,
    coordinates: { x: 4.5, y: 20.5 },
  },
  S: {
    pieceType: PieceType.S,
    box_dimensions: { x: 3, y: 3 },
    rotation_state: 0,
    coordinates: { x: 4.5, y: 20.5 },
  },
  Z: {
    pieceType: PieceType.Z,
    box_dimensions: { x: 3, y: 3 },
    rotation_state: 0,
    coordinates: { x: 4.5, y: 20.5 },
  },
};

// Offsets from axis of rotation to the center of the block
const DEFAULT_BLOCK_OFFSETS: Record<PieceType, Vector2[]> = {
  I: [
    { x: -1.5, y: 0.5 },
    { x: -0.5, y: 0.5 },
    { x: 0.5, y: 0.5 },
    { x: 1.5, y: 0.5 },
  ],
  O: [
    { x: -0.5, y: -0.5 },
    { x: -0.5, y: 0.5 },
    { x: 0.5, y: -0.5 },
    { x: 0.5, y: 0.5 },
  ],
  T: [
    { x: -1, y: 0 },
    { x: 0, y: 0 },
    { x: 0, y: 1 },
    { x: 1, y: 0 },
  ],
  J: [
    { x: -1, y: 1 },
    { x: -1, y: 0 },
    { x: 0, y: 0 },
    { x: 1, y: 0 },
  ],
  L: [
    { x: -1, y: 0 },
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
  ],
  S: [
    { x: -1, y: 0 },
    { x: 0, y: 0 },
    { x: 0, y: 1 },
    { x: 1, y: 1 },
  ],
  Z: [
    { x: -1, y: 1 },
    { x: 0, y: 1 },
    { x: 0, y: 0 },
    { x: 1, y: 0 },
  ],
};

const rotateCW90 = ({ x, y }: Vector2): Vector2 => ({
  x: y,
  y: -x,
});

const rotateCCW90 = ({ x, y }: Vector2): Vector2 => ({
  x: -y,
  y: x,
});

const rotate180 = ({ x, y }: Vector2): Vector2 => ({
  x: -x,
  y: -y,
});

const add = (coord1: Vector2, coord2: Vector2): Vector2 => ({
  x: coord1.x + coord2.x,
  y: coord1.y + coord2.y,
});

export const getOccupiedCoordinatesForPiece = (piece: Piece): Vector2[] => {
  const { pieceType, rotation_state, coordinates } = piece;

  const rotateOffset = (offset: Vector2): Vector2 => {
    switch (rotation_state) {
      case 1:
        return rotateCCW90(offset);
      case 2:
        return rotate180(offset);
      case 3:
        return rotateCW90(offset);
      default:
        return offset;
    }
  };

  return DEFAULT_BLOCK_OFFSETS[pieceType].map((offset) =>
    add(coordinates, rotateOffset(offset)),
  );
};

export const wouldOccupy = (
  piece: Piece,
  currentlyOccupied: Vector2[],
): boolean => {
  const key = ({ x, y }: Vector2) => `${x},${y}`;
  const occupied = new Set(currentlyOccupied.map(key));

  // Add borders of board (except top)

  for (let x = -0.5; x <= 10.5; x++) {
    occupied.add(key({ x, y: -0.5 }));
  }

  // Up to 30.5 for sanity check
  for (let y = 0.5; y <= 30.5; y++) {
    occupied.add(key({ x: -0.5, y }));
    occupied.add(key({ x: 10.5, y }));
  }

  return getOccupiedCoordinatesForPiece(piece).some((c) =>
    occupied.has(key(c)),
  );
};

export const getRotatedPiece = (
  piece: Piece,
  currentlyOccupied: Vector2[],
  rotateCCW: boolean,
): Piece | null => {
  const pieceCopy: Piece = { ...piece, coordinates: { ...piece.coordinates } };

  const newCoords: Vector2 | null = getWallKickPosition(
    piece,
    currentlyOccupied,
    rotateCCW,
  );
  if (newCoords === null) {
    return null;
  }

  pieceCopy.rotation_state =
    (pieceCopy.rotation_state + (rotateCCW ? 1 : 3)) % 4;
  pieceCopy.coordinates = newCoords;

  return pieceCopy;
};
