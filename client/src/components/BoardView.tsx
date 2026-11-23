import React from "react";
import Cell from "./Cell";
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
  const CELL_SIZE_PX = 30;

  const { width, height } = board.config;

  const cells = new Array<CellData | null>(width * height).fill(null);

  const putCell = ({ x, y }: Vector2, color: string, ghost: boolean) => {
    const col = Math.floor(x);
    const row = Math.floor(y);
    if (col < 0 || col >= width || row < 0 || row >= height) {
      return;
    }

    const key = row * width + col;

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
  for (let row = height - 1; row >= 0; row--) {
    for (let col = 0; col < width; col++) {
      const key = row * width + col;
      rendered.push(
        <Cell key={key} color={cells[key]?.color} ghost={cells[key]?.ghost} />,
      );
    }
  }

  return (
    <div
      className="grid"
      style={{
        width: `${width * CELL_SIZE_PX}px`,
        gridTemplateColumns: `repeat(${width}, 1fr)`,
      }}
    >
      {rendered}
    </div>
  );
};

export default BoardView;
