import type { PieceType } from "./pieces";

const PIECES: readonly PieceType[] = ["I", "O", "T", "J", "L", "S", "Z"];

// Mulberry32
export const createRng = (seed: number): (() => number) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export function* createSevenBag(
  seed: number,
): Generator<PieceType, never, unknown> {
  const rng = createRng(seed);

  while (true) {
    const bag: PieceType[] = [...PIECES];

    // Fisher–Yates shuffle
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }

    for (const piece of bag) {
      yield piece;
    }
  }
}

export const getNextPieceFromBag = (
  bag: Generator<PieceType, never, unknown>,
): PieceType => {
  return bag.next().value;
};
