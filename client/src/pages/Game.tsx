import React from "react";
import BoardView from "../components/BoardView";
import PiecePreview from "../components/PiecePreview";
import { useTetris } from "../hooks/useTetris";

const Game = () => {
  // Pass in { width: ..., height: ...}, { dasMs: ..., arrMs: ..., softDropFactor: ... } to customize
  const { board, restart } = useTetris();
  const { score, lines, level } = board.stats;

  return (
    <div className="flex min-h-screen items-center justify-center gap-6 bg-neutral-950 p-4 text-white">
      {/* Hold piece */}
      <aside className="w-24">
        <h2 className="mb-1 text-sm uppercase text-neutral-400">Hold</h2>
        <PiecePreview type={board.held} />
      </aside>

      {/* The actual board and a pause screen modal */}
      <div className="relative border-2 border-neutral-600">
        <BoardView board={board} />

        {board.status !== "playing" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/70">
            <p className="text-2xl font-bold">
              {board.status === "paused" ? "Paused" : "Game Over"}
            </p>
            {board.status === "over" && (
              <button
                className="rounded bg-white px-4 py-1 text-black"
                onClick={restart}
              >
                Restart
              </button>
            )}
          </div>
        )}
      </div>

      {/* Game statistics */}
      <aside className="w-24 space-y-4">
        <div>
          <h2 className="mb-1 text-sm uppercase text-neutral-400">Next</h2>
          {board.queue.map((t, i) => (
            <PiecePreview key={i} type={t} />
          ))}
        </div>
        <dl className="text-sm tabular-nums">
          <dt className="text-neutral-400">Score</dt>
          <dd>{score}</dd>
          <dt className="text-neutral-400">Lines</dt>
          <dd>{lines}</dd>
          <dt className="text-neutral-400">Level</dt>
          <dd>{level}</dd>
        </dl>
      </aside>
    </div>
  );
};

export default Game;
