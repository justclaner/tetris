import React from "react";
import Cell from "./Cell";
import { BOARD_WIDTH, VISIBLE_HEIGHT } from "../game/constants";
import { getHardMovePreview } from "../game/engine";
import {
  type Board,
  PieceColor,
  getOccupiedCoordinatesForPiece,
} from "../game/pieces";
import type { Vector2 } from "../utils/types";

interface Props {
  board: Board;
}

interface CellData {
  color: string;
  ghost: boolean;
}

const BoardView = ({ board }: Props) => {
  const cells = new Array<CellData | null>(BOARD_WIDTH * VISIBLE_HEIGHT).fill(
    null,
  );

  const putCell = ({ x, y }: Vector2, color: string, ghost: boolean) => {
    const col = Math.floor(x);
    const row = Math.floor(y);
    if (col < 0 || col >= BOARD_WIDTH || row < 0 || row >= VISIBLE_HEIGHT) {
      return;
    }

    const key = row * BOARD_WIDTH + col;

    cells[key] = { color, ghost };
  };

  for (const block of board.blocks) {
    putCell(block.coordinates, block.color, false);
  }

  const piece = board.currentPiece;
  if (piece) {
    const landed = getHardMovePreview(piece, board, { x: 0, y: -1 });
    // Render ghost if valid
    if (landed) {
      for (const cell of getOccupiedCoordinatesForPiece({
        ...piece,
        coordinates: landed,
      })) {
        putCell(cell, PieceColor[piece.pieceType], true);
      }
    }

    // Actual piece rendered after ghost
    for (const cell of getOccupiedCoordinatesForPiece(piece)) {
      putCell(cell, PieceColor[piece.pieceType], false);
    }
  }

  const rendered = [];
  for (let row = VISIBLE_HEIGHT - 1; row >= 0; row--) {
    for (let col = 0; col < BOARD_WIDTH; col++) {
      const key = row * BOARD_WIDTH + col;
      rendered.push(
        <Cell key={key} color={cells[key]?.color} ghost={cells[key]?.ghost} />,
      );
    }
  }

  return <div className="grid w-75 grid-cols-10">{rendered}</div>;
};

export default BoardView;
