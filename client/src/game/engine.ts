import { createSevenBag, getNextPieceFromBag } from "./bag";
import { wouldOccupy } from "./collision";
import {
  BOARD_WIDTH,
  VISIBLE_HEIGHT,
  QUEUE_SIZE,
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
  SOFT_DROP_FACTOR,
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

// Create a default Piece object based on a given PieceType
const spawnPiece = (pieceType: PieceType): Piece => {
  const defaultPiece = DEFAULT_PIECES[pieceType];
  return {
    ...defaultPiece,
    coordinates: { ...defaultPiece.coordinates },
  };
};

// Gets the next piece type from the current queue
const drawPiece = (board: Board): PieceType => {
  const next = board.queue.shift()!;
  board.queue.push(getNextPieceFromBag(board.bag));
  board.piecesDrawn++;
  return next;
};

export const createBoard = (
  seed = Math.floor(Math.random() * 9999999 + 1),
): Board => {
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
    stats: {
      score: 0,
      lines: 0,
      level: 1,
      combo: -1,
      backToBack: false,
    },
    status: "playing",
    timing: {
      gravityAcc: 0,
      lockTimer: 0,
      lockResets: 0,
      lowestY: 20, // default
    },
    lastActionWasRotation: false,
    softDropping: false,
  };
  board.currentPiece = spawnPiece(drawPiece(board));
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

export const rotate = (board: Board, rotateCCW: boolean): boolean => {
  const p = board.currentPiece;
  if (!p || board.status !== "playing") {
    return false;
  }

  const rotated = getRotatedPiece(
    p,
    getOccupiedCoordinatesForBoard(board),
    rotateCCW,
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
  board.currentPiece = spawnPiece(incoming);
  board.timing.lowestY = board.currentPiece.coordinates.y;

  if (wouldOccupy(board.currentPiece, getOccupiedCoordinatesForBoard(board))) {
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
  board.timing.gravityAcc =
    board.timing.lockTimer =
    board.timing.lockResets =
      0;
  board.lastActionWasRotation = false;

  const lockOut = cells.every((cell) => cell.y >= VISIBLE_HEIGHT);
  board.currentPiece = spawnPiece(drawPiece(board));
  board.timing.lowestY = board.currentPiece.coordinates.y;
  if (
    lockOut ||
    wouldOccupy(board.currentPiece, getOccupiedCoordinatesForBoard(board))
  ) {
    board.status = "over"; // also covers block-out
  }
};

const clearLines = (board: Board): number => {
  const counts = new Map<number, number>();

  for (const block of board.blocks) {
    const row = Math.floor(block.coordinates.y);
    counts.set(row, (counts.get(row) ?? 0) + 1);
  }

  const full = [...counts]
    .filter(([, count]) => count === BOARD_WIDTH)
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

export const tick = (board: Board, dtMs: number): void => {
  if (board.status !== "playing" || !board.currentPiece) {
    return;
  }

  if (isGrounded(board)) {
    board.timing.gravityAcc = 0;
    board.timing.lockTimer += dtMs;
    if (
      board.timing.lockTimer >= LOCK_DELAY_MS ||
      board.timing.lockResets >= MAX_LOCK_RESETS
    ) {
      lockPiece(board);
    }
    return;
  }

  board.timing.lockTimer = 0;
  board.timing.gravityAcc += dtMs;
  const interval =
    gravityIntervalMs(board.stats.level) /
    (board.softDropping ? SOFT_DROP_FACTOR : 1);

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
