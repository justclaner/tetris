import { createSevenBag, getNextPieceFromBag } from "./bag";
import { wouldOccupy } from "./collision";

import {
  type BoardConfig,
  DEFAULT_BOARD_CONFIG,
  QUEUE_SIZE,
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
  DEFAULT_HANDLING_CONFIG,
  type GameMode,
  type EndReason,
  SPRINT_LINES,
} from "./constants";

import {
  type Board,
  type Piece,
  type PieceType,
  PieceColor,
  getOccupiedCoordinatesForPiece,
  DEFAULT_PIECES,
} from "./pieces";

import { isTSpin, applyScore } from "./scoring";
import { getRotatedPiece } from "./srs";
import type { Vector2 } from "../utils/types";

/*-----------*
Board Setup
*------------*/

// Get the spawning x coordinate of the axis of rotation of a piece
// based on the piece type a customizable board width.
const spawnX = (type: PieceType, width: number): number => {
  switch (type) {
    case "I":
      return Math.floor((width - 4) / 2) + 2;
    case "O":
      return Math.floor((width - 2) / 2) + 1;
    default:
      return Math.floor((width - 3) / 2) + 1.5;
  }
};

// Create a default Piece object based on a given PieceType
const spawnPiece = (
  pieceType: PieceType,
  { width, height }: BoardConfig,
): Piece => {
  const { coordinates, ...rest } = DEFAULT_PIECES[pieceType];
  return {
    ...rest,
    coordinates: {
      x: spawnX(pieceType, width),
      y: coordinates.y + height - DEFAULT_BOARD_CONFIG.height,
    },
  };
};

// Gets the next piece type from the current queue
const drawPiece = (board: Board): PieceType => {
  const next = board.queue.shift()!;
  board.queue.push(getNextPieceFromBag(board.bag));
  board.piecesDrawn++;
  return next;
};

interface CreateBoardOptions {
  config?: BoardConfig;
  mode?: GameMode;
  seed?: number;
}

export const createBoard = ({
  config = DEFAULT_BOARD_CONFIG,
  mode = "endless",
  seed = Math.floor(Math.random() * 9999999 + 1),
}: CreateBoardOptions = {}): Board => {
  const bag = createSevenBag(seed);
  const board: Board = {
    config,
    mode,
    seed,
    bag,
    queue: Array.from({ length: QUEUE_SIZE }, () => getNextPieceFromBag(bag)),
    piecesDrawn: QUEUE_SIZE,
    blocks: [],
    currentPiece: null,
    held: null,
    canHold: true,
    stats: {
      score: 0,
      lines: 0,
      level: 1,
      combo: -1,
      backToBack: false,
      timeMs: 0,
      pieces: 0,
    },
    status: "playing",
    timing: {
      gravityAcc: 0,
      lockTimer: 0,
      lockResets: 0,
      lowestY: config.height,
    },
    lastActionWasRotation: false,
    softDropping: false,
  };
  board.currentPiece = spawnPiece(drawPiece(board), config);
  board.timing.lowestY = board.currentPiece.coordinates.y; // sanity check
  return board;
};

/*-----------------------------*
Piece Positioning and Movement
*------------------------------*/

// Returns a boolean of whether moving a piece on a board in the direction (dx, dy)
// would collide with existing blocks.
const collidesAt = (
  board: Board,
  piece: Piece,
  dx: number,
  dy: number,
): boolean =>
  wouldOccupy(
    {
      ...piece,
      coordinates: { x: piece.coordinates.x + dx, y: piece.coordinates.y + dy },
    },
    getOccupiedCoordinatesForBoard(board),
    board.config,
  );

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
  while (!collidesAt(board, pieceCopy, direction.x, direction.y)) {
    pieceCopy.coordinates.x += direction.x;
    pieceCopy.coordinates.y += direction.y;
  }

  return pieceCopy.coordinates;
};

// Checks if it would occupy the bottom border of the board if placed one cell lower
const isGrounded = (board: Board) =>
  collidesAt(board, board.currentPiece!, 0, -1);

// After any successful move/rotate: restart lock delay if still touching the floor
const onPieceChanged = (board: Board): void => {
  if (isGrounded(board)) {
    board.timing.lockTimer = 0;
    board.timing.lockResets++;
  }
};

// Attempts moving a piece in one direction, returns true on success
export const tryStep = (board: Board, dx: number, dy: number): boolean => {
  const piece = board.currentPiece;
  if (!piece || board.status !== "playing") {
    return false;
  }

  if (collidesAt(board, piece, dx, dy)) {
    return false;
  }

  const moved: Piece = {
    ...piece,
    coordinates: { x: piece.coordinates.x + dx, y: piece.coordinates.y + dy },
  };

  board.currentPiece = moved;
  if (moved.coordinates.y < board.timing.lowestY) {
    board.timing.lowestY = moved.coordinates.y;
    board.timing.lockResets = 0;
  }
  board.lastActionWasRotation = false;
  if (dx !== 0) {
    onPieceChanged(board);
  }

  return true;
};

export const setSoftDrop = (board: Board, on: boolean): void => {
  board.softDropping = on;
};

export const sonicDrop = (board: Board): void => {
  while (tryStep(board, 0, -1)) {
    board.stats.score += 1;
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

  board.stats.score += 2 * (piece.coordinates.y - landed.y);
  board.currentPiece = { ...piece, coordinates: landed };
  if (landed.y !== piece.coordinates.y) {
    board.lastActionWasRotation = false;
  }
  lockPiece(board);
};

// A hard horizontal move and then hard drop
export const hardMove = (board: Board, dir: -1 | 1): void => {
  const piece = board.currentPiece;
  if (!piece || board.status !== "playing") {
    return;
  }

  const landed = getHardMovePreview(piece, board, { x: dir, y: 0 });
  if (landed === null || landed.x === piece.coordinates.x) {
    return;
  }

  board.currentPiece = { ...piece, coordinates: landed };
  board.lastActionWasRotation = false;
  onPieceChanged(board);
};

export const rotate = (board: Board, rotateCCW: boolean): boolean => {
  const p = board.currentPiece;
  if (!p || board.status !== "playing") {
    return false;
  }

  const rotated = getRotatedPiece(
    p,
    getOccupiedCoordinatesForBoard(board),
    rotateCCW,
    board.config,
  );
  if (rotated === null) {
    return false;
  }

  board.currentPiece = rotated;

  // In case of SRS wall kick lowering the piece
  if (rotated.coordinates.y < board.timing.lowestY) {
    board.timing.lowestY = rotated.coordinates.y;
    board.timing.lockResets = 0;
  }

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
  board.currentPiece = spawnPiece(incoming, board.config);
  board.timing.lowestY = board.currentPiece.coordinates.y;

  if (
    wouldOccupy(
      board.currentPiece,
      getOccupiedCoordinatesForBoard(board),
      board.config,
    )
  ) {
    board.status = "over";
  }

  board.canHold = false;
  board.timing.gravityAcc =
    board.timing.lockTimer =
    board.timing.lockResets =
      0;
  board.lastActionWasRotation = false;
};

/*-----------------------------*
Piece Placing
*------------------------------*/

const isSprintCompleted = (board: Board): boolean =>
  board.mode === "sprint40" && board.stats.lines >= SPRINT_LINES;

// Only meaningful once board.status === "over"
export const getEndReason = (board: Board): EndReason =>
  isSprintCompleted(board) ? "completed" : "topout";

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

  board.stats.pieces++;

  const cleared = clearLines(board);
  applyScore(board, cleared, tSpin);

  board.canHold = true;
  board.timing.gravityAcc =
    board.timing.lockTimer =
    board.timing.lockResets =
      0;
  board.lastActionWasRotation = false;

  const lockOut = cells.every((cell) => cell.y >= board.config.height);
  board.currentPiece = spawnPiece(drawPiece(board), board.config);
  board.timing.lowestY = board.currentPiece.coordinates.y;
  if (
    isSprintCompleted(board) ||
    lockOut ||
    wouldOccupy(
      board.currentPiece,
      getOccupiedCoordinatesForBoard(board),
      board.config,
    )
  ) {
    board.status = "over"; // also covers block-out and sprint completion
  }
};

const clearLines = (board: Board): number => {
  const counts = new Map<number, number>();

  for (const block of board.blocks) {
    const row = Math.floor(block.coordinates.y);
    counts.set(row, (counts.get(row) ?? 0) + 1);
  }

  const full = [...counts]
    .filter(([, count]) => count === board.config.width)
    .map(([row]) => row); // array destructuring for only first element
  if (full.length === 0) {
    return 0;
  }

  board.blocks = board.blocks
    .filter((block) => !full.includes(Math.floor(block.coordinates.y)))
    .map((block) => {
      const row = Math.floor(block.coordinates.y);
      const shift = full.filter((r) => r < row).length;
      return {
        ...block,
        coordinates: { x: block.coordinates.x, y: block.coordinates.y - shift },
      };
    });
  return full.length;
};

const gravityIntervalMs = (level: number): number => {
  level = Math.max(1, Math.min(level, 20));
  return 1000 * Math.pow(0.8 - (level - 1) * 0.007, level - 1);
};

export const tick = (
  board: Board,
  deltaMs: number,
  softDropFactor: number = DEFAULT_HANDLING_CONFIG.softDropFactor,
): void => {
  if (board.status !== "playing" || !board.currentPiece) {
    return;
  }

  board.stats.timeMs += deltaMs;

  if (isGrounded(board)) {
    board.timing.gravityAcc = 0;
    board.timing.lockTimer += deltaMs;
    if (
      board.timing.lockTimer >= LOCK_DELAY_MS ||
      board.timing.lockResets >= MAX_LOCK_RESETS
    ) {
      lockPiece(board);
      // Re-run with no elapsed time so a held soft drop moves the new piece immediately
      tick(board, 0, softDropFactor);
    }
    return;
  }

  board.timing.lockTimer = 0;
  board.timing.gravityAcc += deltaMs;
  // The interval is 0 when softDropFactor is Infinity, so the loop below
  // keeps stepping down until the piece is blocked
  const interval =
    gravityIntervalMs(board.stats.level) /
    (board.softDropping ? softDropFactor : 1);

  while (board.timing.gravityAcc >= interval) {
    board.timing.gravityAcc -= interval;
    if (!tryStep(board, 0, -1)) {
      break;
    }
    if (board.softDropping) {
      board.stats.score += 1;
    }
  }
};

export const togglePause = (board: Board): void => {
  if (board.status === "playing") {
    board.status = "paused";
  } else if (board.status === "paused") {
    board.status = "playing";
  }
};
