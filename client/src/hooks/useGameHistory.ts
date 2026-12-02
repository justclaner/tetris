import { useCallback, useEffect, useState } from "react";

import { fetchGames, GAMES_PER_PAGE, type GameRecord } from "../api/games";
import type { GameMode } from "../game/constants";
import { handleApiError } from "../utils/helper";

interface HistoryResult {
  key: string;
  games: GameRecord[];
  total: number;
  error: string | null;
}

export const useGameHistory = (
  username: string | null,
  mode: GameMode | null,
  page: number,
) => {
  const [result, setResult] = useState<HistoryResult | null>(null);
  const [attempt, setAttempt] = useState(0);

  // A result only counts if it belongs to the current query
  const key = `${username}|${mode}|${page}|${attempt}`;
  const current = result !== null && result.key === key ? result : null;
  const isLoading = username !== null && current === null;

  useEffect(() => {
    if (username === null) {
      return;
    }

    let cancelled = false;
    fetchGames({ username, page, mode: mode ?? undefined })
      .then(({ games, total }) => {
        if (!cancelled) {
          setResult({ key, games, total, error: null });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setResult({
            key,
            games: [],
            total: 0,
            error: handleApiError(error).message,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [username, mode, page, key]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  return {
    games: current?.games ?? [],
    isLoading,
    error: current?.error ?? null,
    total: current?.total ?? null,
    totalPages:
      current === null
        ? null
        : Math.max(1, Math.ceil(current.total / GAMES_PER_PAGE)),
    retry,
  };
};
