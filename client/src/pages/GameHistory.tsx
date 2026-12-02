import { useState } from "react";
import { Link } from "react-router-dom";

import GameRow from "../components/GameRow";

import { useAuth } from "../context/auth";
import type { GameMode } from "../game/constants";
import { useGameHistory } from "../hooks/useGameHistory";

const FILTERS: readonly { mode: GameMode | null; label: string }[] = [
  { mode: null, label: "All" },
  { mode: "sprint40", label: "Sprint" },
  { mode: "endless", label: "Endless" },
];

const GameHistory = () => {
  const { state } = useAuth();
  const [mode, setMode] = useState<GameMode | null>(null);
  const [page, setPage] = useState(1);

  const user = state.status === "authenticated" ? state.user : null;
  const { games, isLoading, error, total, totalPages, retry } = useGameHistory(
    user?.username ?? null,
    mode,
    page,
  );

  const handleModeChange = (nextMode: GameMode | null) => {
    setMode(nextMode);
    setPage(1);
  };

  // User is a guest
  if (user === null) {
    return (
      <div className="page">
        <div className="flex flex-col items-center gap-4">
          <h1 className="page-title">Game History</h1>
          <p className="text-neutral-400">Log in to see your saved games.</p>
          <Link className="link-subtle" to="/login">
            Log in
          </Link>
        </div>
      </div>
    );
  }

  const rows = [];
  for (const game of games) {
    const player = game.players.find(
      (candidate) => candidate.kind === "user" && candidate.userId === user._id,
    );

    // Sanity check
    if (!player) {
      continue;
    }

    rows.push(<GameRow key={game._id} game={game} stats={player.stats} />);
  }

  const canGoPrevious = !isLoading && page > 1;
  const canGoNext = !isLoading && totalPages !== null && page < totalPages;

  return (
    <div className="page items-start">
      <div className="flex w-full max-w-xl flex-col gap-6">
        <h1 className="page-title">Game History</h1>

        {/* Mode filter */}
        <section className="flex gap-3">
          {FILTERS.map((filter) => {
            const isSelected = filter.mode === mode;
            return (
              <button
                key={filter.label}
                aria-pressed={isSelected}
                onClick={() => handleModeChange(filter.mode)}
                className={`rounded-lg border px-4 py-2 transition ${
                  isSelected
                    ? "border-white bg-neutral-800"
                    : "border-neutral-700 hover:border-neutral-500"
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </section>

        {/* Game list */}
        {isLoading && <p className="text-neutral-400">Loading...</p>}

        {!isLoading && total === 0 && error === null && (
          <p className="text-neutral-400">No games yet. Go play one!</p>
        )}

        {rows.length > 0 && <ul className="flex flex-col gap-3">{rows}</ul>}

        {error !== null && (
          <div className="flex items-center gap-3">
            <p className="text-sm text-red-500">{error}</p>
            <button className="link-subtle" onClick={retry}>
              Retry
            </button>
          </div>
        )}

        {/* Pagination */}
        <div className="flex items-center justify-between">
          <button
            className="rounded-lg border border-neutral-700 px-4 py-2 transition hover:border-neutral-500 disabled:cursor-not-allowed disabled:opacity-40"
            disabled={!canGoPrevious}
            onClick={() => setPage((current) => current - 1)}
          >
            Previous
          </button>
          <span className="text-sm text-neutral-400 tabular-nums">
            Page {page}
            {totalPages !== null && ` of ${totalPages}`}
          </span>
          <button
            className="rounded-lg border border-neutral-700 px-4 py-2 transition hover:border-neutral-500 disabled:cursor-not-allowed disabled:opacity-40"
            disabled={!canGoNext}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </button>
        </div>

        <Link className="link-subtle text-center" to="/">
          Back to Menu
        </Link>
      </div>
    </div>
  );
};

export default GameHistory;
