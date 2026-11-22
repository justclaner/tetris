import {
  type Board,
  type Block,
  type Piece,
  type PieceType,
  wouldOccupy,
  getOccupiedCoordinatesForPiece,
  DEFAULT_PIECES,
} from "./pieces";

import { PieceColor } from "./pieces";
import { createSevenBag, getNextPieceFromBag } from "./bag";
import type { Vector2 } from "../utils/types";

const spawnPiece = (pieceType: PieceType): Piece => {
  const defaultPiece = DEFAULT_PIECES[pieceType];
  return {
    ...defaultPiece,
    coordinates: { ...defaultPiece.coordinates },
    box_dimensions: { ...defaultPiece.box_dimensions },
  };
};

export const createBoard = (): Board => {
  const seed = Math.floor(Math.random() * 9999999 + 1);
  const bag = createSevenBag(seed);

  return {
    seed,
    bag,
    blocks: [],
    currentPiece: spawnPiece(getNextPieceFromBag(bag)),
  };
};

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

  while (true) {
    pieceCopy.coordinates.x += direction.x;
    pieceCopy.coordinates.y += direction.y;
    if (wouldOccupy(pieceCopy, getOccupiedCoordinatesForBoard(board))) {
      // undo the change
      pieceCopy.coordinates.x -= direction.x;
      pieceCopy.coordinates.y -= direction.y;
      break;
    }
  }

  return pieceCopy.coordinates;
};

// Moves the board's current piece in `direction` as far as possible and updates the board
export const move = (
  board: Board,
  direction: Vector2,
  hardDrop: boolean = false,
): void => {
  if (board.currentPiece === null) {
    return;
  }
  const finalCoordinates: Vector2 | null = getHardMovePreview(
    board.currentPiece,
    board,
    direction,
  );
  if (finalCoordinates === null) {
    return;
  }

  board.currentPiece.coordinates = finalCoordinates;

  if (hardDrop && direction.y < 0) {
    const pieceColor: PieceColor = PieceColor[board.currentPiece.pieceType];
    for (const coordinates of getOccupiedCoordinatesForPiece(
      board.currentPiece,
    )) {
      const block: Block = { coordinates, color: pieceColor };
      board.blocks.push(block);
    }

    board.currentPiece = spawnPiece(getNextPieceFromBag(board.bag));
  }
};
