import React from "react";
import Cell from "./Cell";
import {
  PieceColor,
  type PieceType,
  getOccupiedCoordinatesForPiece,
} from "../game/pieces";

const PiecePreview = ({ type }: { type: PieceType | null }) => {
  if (!type) {
    return <div className="h-10 w-20" />;
  }

  const coords = getOccupiedCoordinatesForPiece({
    pieceType: type,
    rotation_state: 0,
    coordinates: { x: 0, y: 0 },
  });

  const xs = coords.map((cell) => cell.x);
  const ys = coords.map((cell) => cell.y);
  const [minX, maxX] = [Math.min(...xs), Math.max(...xs)];
  const [minY, maxY] = [Math.min(...ys), Math.max(...ys)];
  const width = maxX - minX + 1;
  const height = maxY - minY + 1;

  const filled = new Set(
    /*
     * (col, row) --> row is maxY - cell.y because the game's y coordinate increases upward
     * but DOM rows increase downward. See for loop below, which iterates from left-to-right
     * and top-to-bottom.
     */
    coords.map((cell) => `${cell.x - minX},${maxY - cell.y}`),
  );

  const cells = [];

  // Cells with color === null are empty
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      cells.push(
        <Cell
          key={`${row},${col}`}
          color={filled.has(`${col},${row}`) ? PieceColor[type] : null}
        />,
      );
    }
  }

  return (
    <div className="flex h-12 w-20 items-center justify-center">
      <div
        className="grid"
        style={{ gridTemplateColumns: `repeat(${width}, 1.25rem)` }}
      >
        {cells}
      </div>
    </div>
  );
};

export default PiecePreview;
