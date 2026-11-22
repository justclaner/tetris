import {
  type Board,
  type Piece,
  type PieceType,
  wouldOccupy,
  getOccupiedCoordinatesForPiece,
  getRotatedPiece,
  DEFAULT_PIECES,
} from "./pieces";
import { isTSpin, applyScore } from "./scoring";

import { PieceColor } from "./pieces";
import { createSevenBag, getNextPieceFromBag } from "./bag";
import type { Vector2 } from "../utils/types";

/*-----------*
Board Setup
*------------*/

const QUEUE_SIZE = 5;

// Create a default Piece object based on a given PieceType
const spawnPiece = (pieceType: PieceType): Piece => {
  const defaultPiece = DEFAULT_PIECES[pieceType];
  return {
    ...defaultPiece,
    coordinates: { ...defaultPiece.coordinates },
    box_dimensions: { ...defaultPiece.box_dimensions },
  };
};

// Gets the next piece type from the current queue
const drawPiece = (board: Board): PieceType => {
  const next = board.queue.shift()!;
  board.queue.push(getNextPieceFromBag(board.bag));
  board.piecesDrawn++;
  return next;
};

export const createBoard = (): Board => {
  const seed = Math.floor(Math.random() * 9999999 + 1);
  const bag = createSevenBag(seed);
  const board: Board = {
    seed,
    bag,
    queue: Array.from({ length: QUEUE_SIZE }, () => getNextPieceFromBag(bag)),
    piecesDrawn: QUEUE_SIZE,
    blocks: [],
    currentPiece: null,
    held: null,
    canHold: true,
    score: 0,
    lines: 0,
    level: 1,
    combo: -1,
    backToBack: false,
    status: "playing",
    gravityAcc: 0,
    lockTimer: 0,
    lockResets: 0,
    lastActionWasRotation: false,
  };
  board.currentPiece = spawnPiece(drawPiece(board));
  return board;
};

/*-----------------------------*
Piece Positioning and Movement
*------------------------------*/

export const getOccupiedCoordinatesForBoard = (board: Board): Vector2[] =>
  board.blocks.map((block) => block.coordinates);

// Returns coordinates of a piece after moving in `direction` (as far as possible)
// Returns null on invalid direction
export const getHardMovePreview = (
  piece: Piece,
  board: Board,
  direction: Vector2,
): Vector2 | null => {
  if (
    direction.x * direction.y !== 0 ||
    direction.y > 0 ||
    (direction.x === 0 && direction.y === 0)
  ) {
    return null;
  }

  const pieceCopy: Piece = { ...piece, coordinates: { ...piece.coordinates } };

  const occupied = getOccupiedCoordinatesForBoard(board);

  while (true) {
    pieceCopy.coordinates.x += direction.x;
    pieceCopy.coordinates.y += direction.y;
    if (wouldOccupy(pieceCopy, occupied)) {
      // undo the change
      pieceCopy.coordinates.x -= direction.x;
      pieceCopy.coordinates.y -= direction.y;
      break;
    }
  }

  return pieceCopy.coordinates;
};

const occupiedOf = getOccupiedCoordinatesForBoard;

// Checks if it would occupy the bottom border of the board if placed one cell lower
const isGrounded = (board: Board): boolean => {
  const piece = board.currentPiece!;
  return wouldOccupy(
    {
      ...piece,
      coordinates: { x: piece.coordinates.x, y: piece.coordinates.y - 1 },
    },
    occupiedOf(board),
  );
};

// After any successful move/rotate: restart lock delay if still touching the floor
const onPieceChanged = (board: Board): void => {
  if (isGrounded(board)) {
    board.lockTimer = 0;
    board.lockResets++;
  }
};

// Attempts moving a piece in one direction, returns true on success
export const tryStep = (board: Board, dx: number, dy: number): boolean => {
  const piece = board.currentPiece;
  if (!piece || board.status !== "playing") {
    return false;
  }

  const moved: Piece = {
    ...piece,
    coordinates: { x: piece.coordinates.x + dx, y: piece.coordinates.y + dy },
  };
  if (wouldOccupy(moved, occupiedOf(board))) {
    return false;
  }

  board.currentPiece = moved;
  board.lastActionWasRotation = false;
  if (dx !== 0) {
    onPieceChanged(board);
  }

  return true;
};

export const softDrop = (board: Board): void => {
  if (tryStep(board, 0, -1)) {
    board.score += 1;
  }
};

export const hardDrop = (board: Board): void => {
  const piece = board.currentPiece;
  if (!piece || board.status !== "playing") {
    return;
  }

  const landed = getHardMovePreview(piece, board, { x: 0, y: -1 });
  if (landed === null) {
    return;
  }

  board.score += 2 * (piece.coordinates.y - landed.y);
  board.currentPiece = { ...piece, coordinates: landed };
  if (landed.y !== piece.coordinates.y) {
    board.lastActionWasRotation = false;
  }
  lockPiece(board);
};

export const rotate = (board: Board, rotateCCW: boolean): boolean => {
  const p = board.currentPiece;
  if (!p || board.status !== "playing") {
    return false;
  }

  const rotated = getRotatedPiece(p, occupiedOf(board), rotateCCW);
  if (rotated === null) {
    return false;
  }

  board.currentPiece = rotated;
  board.lastActionWasRotation = true;
  onPieceChanged(board);
  return true;
};

export const hold = (board: Board): void => {
  const p = board.currentPiece;

  if (!p || !board.canHold || board.status !== "playing") {
    return;
  }

  const incoming = board.held ?? drawPiece(board);
  board.held = p.pieceType;
  board.currentPiece = spawnPiece(incoming);

  if (wouldOccupy(board.currentPiece, occupiedOf(board))) {
    board.status = "over";
  }

  board.canHold = false;
  board.gravityAcc = board.lockTimer = board.lockResets = 0;
  board.lastActionWasRotation = false;
};

/*-----------------------------*
Piece Placing
*------------------------------*/

// Place the actual piece on the board
export const lockPiece = (board: Board): void => {
  const piece = board.currentPiece;
  if (!piece) {
    return;
  }

  const tSpin = isTSpin(board, piece); // before blocks are added
  const cells = getOccupiedCoordinatesForPiece(piece);
  for (const cell of cells) {
    board.blocks.push({
      coordinates: cell,
      color: PieceColor[piece.pieceType],
    });
  }

  const cleared = clearLines(board);
  applyScore(board, cleared, tSpin);

  board.canHold = true;
  board.gravityAcc = board.lockTimer = board.lockResets = 0;
  board.lastActionWasRotation = false;

  const lockOut = cells.every((c) => c.y >= 20); // locked entirely above the visible field
  board.currentPiece = spawnPiece(drawPiece(board));
  if (lockOut || wouldOccupy(board.currentPiece, occupiedOf(board))) {
    board.status = "over"; // also covers block-out
  }
};

const clearLines = (board: Board): number => {
  const counts = new Map<number, number>();

  for (const block of board.blocks) {
    const row = Math.floor(block.coordinates.y);
    counts.set(row, (counts.get(row) ?? 0) + 1);
  }

  const full = [...counts].filter(([, n]) => n === 10).map(([r]) => r);
  if (full.length === 0) {
    return 0;
  }

  board.blocks = board.blocks
    .filter((b) => !full.includes(Math.floor(b.coordinates.y)))
    .map((b) => {
      const row = Math.floor(b.coordinates.y);
      const shift = full.filter((r) => r < row).length;
      return {
        ...b,
        coordinates: { x: b.coordinates.x, y: b.coordinates.y - shift },
      };
    });
  return full.length;
};

const LOCK_DELAY_MS = 500;
const MAX_LOCK_RESETS = 15;

const gravityIntervalMs = (level: number): number =>
  1000 * Math.pow(0.8 - (level - 1) * 0.007, level - 1);

export const tick = (board: Board, dtMs: number): void => {
  if (board.status !== "playing" || !board.currentPiece) {
    return;
  }

  if (isGrounded(board)) {
    board.lockTimer += dtMs;
    if (
      board.lockTimer >= LOCK_DELAY_MS ||
      board.lockResets >= MAX_LOCK_RESETS
    ) {
      lockPiece(board);
    }
    return;
  }

  board.gravityAcc += dtMs;
  const interval = gravityIntervalMs(board.level);
  while (board.gravityAcc >= interval) {
    board.gravityAcc -= interval;
    if (!tryStep(board, 0, -1)) {
      break;
    }
  }
};
