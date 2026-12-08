import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";

import BoardView from "../components/BoardView";
import PiecePreview from "../components/PiecePreview";

import { type SubmitState, useSubmitGame } from "../hooks/useSubmitGame";
import { useSettings } from "../context/settings";
import { useTetris } from "../hooks/useTetris";

import { getEndReason } from "../game/engine";
import type { Board } from "../game/pieces";
import { parseGameSettings } from "../game/settings";
import { formatDuration } from "../utils/format";

const SUBMIT_MESSAGES: Record<SubmitState["kind"], string> = {
  idle: "",
  saving: "Saving game...",
  saved: "Game saved",
  skipped: "Log in to save your games",
  error: "Couldn't save game",
};

const getOverlayTitle = (board: Board): string => {
  if (board.status === "paused") {
    return "Paused";
  }
  return getEndReason(board) === "completed" ? "Sprint Complete" : "Game Over";
};

const Game = () => {
  const [searchParams] = useSearchParams();

  // Cache settings between renders
  const settings = useMemo(
    () => parseGameSettings(searchParams),
    [searchParams],
  );

  const { controls } = useSettings();

  const { board, restart } = useTetris(
    settings.board,
    undefined, // undefined defaults to DEFAULT_HANDLING_CONFIG
    settings.mode,
    controls,
  );

  const { state: submitState, retry: retrySubmit } = useSubmitGame(board);
  const { score, lines, level, timeMs } = board.stats;

  return (
    <div className="page gap-6">
      {/* Hold piece */}
      <aside className="w-24">
        <h2 className="section-label mb-1">Hold</h2>
        <PiecePreview type={board.held} />
      </aside>

      {/* The actual board and a modal for Game Over or Paused */}
      <div className="relative border-2 border-neutral-600">
        <BoardView board={board} />

        {board.status !== "playing" && (
          // Modal
          <div className="absolute min-w-50 inset-0 flex flex-col items-center justify-center gap-3 bg-black/70">
            <p className="text-2xl font-bold">{getOverlayTitle(board)}</p>
            {board.status === "over" && (
              <>
                <p className="text-sm text-neutral-300">
                  {submitState.kind === "error"
                    ? submitState.message
                    : SUBMIT_MESSAGES[submitState.kind]}
                </p>
                {/* Button to retry submitting game on error */}
                {submitState.kind === "error" && (
                  <button
                    className="rounded bg-neutral-700 px-4 py-1"
                    onClick={retrySubmit}
                  >
                    Retry
                  </button>
                )}

                {/* Button to start a new game */}
                <button
                  className="rounded bg-white px-4 py-1 text-black"
                  onClick={restart}
                >
                  Restart
                </button>
              </>
            )}
            <Link className="link-subtle" to="/">
              Back to Menu
            </Link>
          </div>
        )}
      </div>

      {/* Game statistics */}
      <aside className="w-24 space-y-4">
        <div>
          <h2 className="section-label mb-1">Next</h2>
          {board.queue.map((t, i) => (
            <PiecePreview key={i} type={t} />
          ))}
        </div>
        <dl className="text-sm tabular-nums">
          <dt className="text-neutral-400">Time</dt>
          <dd>{formatDuration(timeMs)}</dd>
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
