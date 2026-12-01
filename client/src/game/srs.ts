import { wouldOccupy } from "./collision";
import type { BoardConfig } from "./constants";
import { type Piece, PieceType } from "./pieces";

import type { Vector2 } from "../utils/types";

const USE_AKIRA: boolean = false;

const NON_I_WALL_KICK_TESTS: Record<string, Vector2[]> = {
  "0->3": [
    { x: -1, y: 0 },
    { x: -1, y: 1 },
    { x: 0, y: -2 },
    { x: -1, y: -2 },
  ],
  "3->0": [
    { x: 1, y: 0 },
    { x: 1, y: -1 },
    { x: 0, y: 2 },
    { x: 1, y: 2 },
  ],
  "3->2": [
    { x: 1, y: 0 },
    { x: 1, y: -1 },
    { x: 0, y: 2 },
    { x: 1, y: 2 },
  ],
  "2->3": [
    { x: -1, y: 0 },
    { x: -1, y: 1 },
    { x: 0, y: -2 },
    { x: -1, y: -2 },
  ],
  "2->1": [
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: -2 },
    { x: 1, y: -2 },
  ],
  "1->2": [
    { x: -1, y: 0 },
    { x: -1, y: -1 },
    { x: 0, y: 2 },
    { x: -1, y: 2 },
  ],
  "1->0": [
    { x: -1, y: 0 },
    { x: -1, y: -1 },
    { x: 0, y: 2 },
    { x: -1, y: 2 },
  ],
  "0->1": [
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: -2 },
    { x: 1, y: -2 },
  ],
};

const I_WALL_KICK_TESTS: Record<string, Vector2[]> = {
  "0->3": [
    { x: -2, y: 0 },
    { x: 1, y: 0 },
    { x: -2, y: -1 },
    { x: 1, y: 2 },
  ],
  "3->0": [
    { x: 2, y: 0 },
    { x: -1, y: 0 },
    { x: 2, y: 1 },
    { x: -1, y: -2 },
  ],
  "3->2": [
    { x: -1, y: 0 },
    { x: 2, y: 0 },
    { x: -1, y: 2 },
    { x: 2, y: -1 },
  ],
  "2->3": [
    { x: 1, y: 0 },
    { x: -2, y: 0 },
    { x: 1, y: -2 },
    { x: -2, y: 1 },
  ],
  "2->1": [
    { x: 2, y: 0 },
    { x: -1, y: 0 },
    { x: 2, y: 1 },
    { x: -1, y: -2 },
  ],
  "1->2": [
    { x: -2, y: 0 },
    { x: 1, y: 0 },
    { x: -2, y: -1 },
    { x: 1, y: 2 },
  ],
  "1->0": [
    { x: 1, y: 0 },
    { x: -2, y: 0 },
    { x: 1, y: -2 },
    { x: -2, y: 1 },
  ],
  "0->1": [
    { x: -1, y: 0 },
    { x: 2, y: 0 },
    { x: -1, y: 2 },
    { x: 2, y: -1 },
  ],
};

const AKIRA_I_WALL_KICK_TESTS: Record<string, Vector2[]> = {
  "0->3": [
    { x: -2, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 2 },
    { x: -2, y: -1 },
  ],
  "3->0": [
    { x: 2, y: 0 },
    { x: -1, y: 0 },
    { x: 2, y: 1 },
    { x: -1, y: -2 },
  ],
  "3->2": [
    { x: -1, y: 0 },
    { x: 2, y: 0 },
    { x: -1, y: 2 },
    { x: 2, y: -1 },
  ],
  "2->3": [
    { x: -2, y: 0 },
    { x: 1, y: 0 },
    { x: -2, y: 1 },
    { x: 1, y: -1 },
  ],
  "2->1": [
    { x: 2, y: 0 },
    { x: -1, y: 0 },
    { x: 2, y: 1 },
    { x: -1, y: -1 },
  ],
  "1->2": [
    { x: 1, y: 0 },
    { x: -2, y: 0 },
    { x: 1, y: 2 },
    { x: -2, y: -1 },
  ],
  "1->0": [
    { x: -2, y: 0 },
    { x: 1, y: 0 },
    { x: -2, y: 1 },
    { x: 1, y: -2 },
  ],
  "0->1": [
    { x: 2, y: 0 },
    { x: -1, y: 0 },
    { x: -1, y: 2 },
    { x: 2, y: -1 },
  ],
};

export const nextRotation = (state: number, rotateCCW: boolean): number =>
  (state + (rotateCCW ? 1 : 3)) % 4;

const getWallKickTests = (piece: Piece, rotateCCW: boolean): Vector2[] => {
  const initialRotationState = piece.rotation_state;
  const finalRotationState = nextRotation(piece.rotation_state, rotateCCW);
  const rotationKey = `${initialRotationState}->${finalRotationState}`;

  if (piece.pieceType == PieceType.I) {
    return USE_AKIRA
      ? AKIRA_I_WALL_KICK_TESTS[rotationKey]
      : I_WALL_KICK_TESTS[rotationKey];
  }

  return NON_I_WALL_KICK_TESTS[rotationKey];
};

export const getWallKickPosition = (
  piece: Piece,
  currentlyOccupied: Vector2[],
  rotateCCW: boolean,
  config: BoardConfig,
): Vector2 | null => {
  const pieceCopy: Piece = { ...piece, coordinates: { ...piece.coordinates } };
  pieceCopy.rotation_state = nextRotation(pieceCopy.rotation_state, rotateCCW);

  // (0, 0) check
  if (!wouldOccupy(pieceCopy, currentlyOccupied, config)) {
    return pieceCopy.coordinates;
  }

  const wallKickTests: Vector2[] = getWallKickTests(piece, rotateCCW);
  for (const coord of wallKickTests) {
    pieceCopy.coordinates = {
      x: piece.coordinates.x + coord.x,
      y: piece.coordinates.y + coord.y,
    };
    if (!wouldOccupy(pieceCopy, currentlyOccupied, config)) {
      return pieceCopy.coordinates;
    }
  }

  return null;
};

export const canRotate = (
  piece: Piece,
  currentlyOccupied: Vector2[],
  rotateCCW: boolean,
  config: BoardConfig,
): boolean => {
  return (
    getWallKickPosition(piece, currentlyOccupied, rotateCCW, config) !== null
  );
};

export const getRotatedPiece = (
  piece: Piece,
  currentlyOccupied: Vector2[],
  rotateCCW: boolean,
  config: BoardConfig,
): Piece | null => {
  const pieceCopy: Piece = { ...piece, coordinates: { ...piece.coordinates } };

  const newCoords: Vector2 | null = getWallKickPosition(
    piece,
    currentlyOccupied,
    rotateCCW,
    config,
  );
  if (newCoords === null) {
    return null;
  }

  pieceCopy.rotation_state = nextRotation(pieceCopy.rotation_state, rotateCCW);
  pieceCopy.coordinates = newCoords;

  return pieceCopy;
};
