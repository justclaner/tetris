import { createSevenBag, getNextPieceFromBag } from "./bag";
import type { Board } from "./pieces";

export type SavedBoard = Omit<Board, "bag">;

export const serializeBoard = ({ bag, ...rest }: Board): SavedBoard => rest;

export const deserializeBoard = (saved: SavedBoard): Board => {
  const bag = createSevenBag(saved.seed);
  for (let i = 0; i < saved.piecesDrawn; i++) {
    getNextPieceFromBag(bag);
  }
  return { ...saved, bag };
};
