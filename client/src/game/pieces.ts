import type { BoardConfig, GameMode } from "./constants";
import type { Vector2 } from "../utils/types";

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
  config: BoardConfig;
  mode: GameMode;
  seed: number;
  bag: Generator<PieceType, never, unknown>;
  piecesDrawn: number;
  queue: PieceType[]; // next pieces, length QUEUE_SIZE
  blocks: Block[];
  currentPiece: Piece | null;
  held: PieceType | null;
  canHold: boolean;
  stats: {
    score: number;
    lines: number;
    level: number;
    combo: number; // -1 = no streak
    backToBack: boolean;
    timeMs: number;
    pieces: number;
  };
  status: "playing" | "paused" | "over";
  timing: {
    gravityAcc: number; // gravity acceleration
    lockTimer: number; // lock timer (after LOCK_DELAY_MS, piece is automaticalyl locked)
    lockResets: number; // How many times the lock timer has been reset
    lowestY: number;
  };
  lastActionWasRotation: boolean;
  softDropping: boolean;
}

export interface Piece {
  pieceType: PieceType;
  rotation_state: number; // 0, 1, 2, 3 (counter-clockwise)
  coordinates: Vector2; // { x, y } coordinates of the axis of rotation on the board (0, 0) at bottom left
}

export const DEFAULT_PIECES: Record<PieceType, Piece> = {
  I: {
    pieceType: PieceType.I,
    rotation_state: 0,
    coordinates: { x: 5, y: 20 },
  },
  O: {
    pieceType: PieceType.O,
    rotation_state: 0,
    coordinates: { x: 5, y: 21 },
  },
  T: {
    pieceType: PieceType.T,
    rotation_state: 0,
    coordinates: { x: 4.5, y: 20.5 },
  },
  J: {
    pieceType: PieceType.J,
    rotation_state: 0,
    coordinates: { x: 4.5, y: 20.5 },
  },
  L: {
    pieceType: PieceType.L,
    rotation_state: 0,
    coordinates: { x: 4.5, y: 20.5 },
  },
  S: {
    pieceType: PieceType.S,
    rotation_state: 0,
    coordinates: { x: 4.5, y: 20.5 },
  },
  Z: {
    pieceType: PieceType.Z,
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
