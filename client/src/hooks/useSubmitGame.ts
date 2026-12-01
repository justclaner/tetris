import { useCallback, useEffect, useRef, useState } from "react";

import { useAuth } from "../context/auth";

import type { Board } from "../game/pieces";

import { buildGameSubmission, submitGame } from "../api/games";
import { handleApiError } from "../utils/helper";

export type SubmitState =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved" }
  | { kind: "skipped" } // not logged in
  | { kind: "error"; message: string };

interface SubmitResult {
  board: Board;
  state: SubmitState;
}

export const useSubmitGame = (board: Board) => {
  const { state: authState } = useAuth();
  const isGuest = authState.status === "guest";
  const [result, setResult] = useState<SubmitResult | null>(null);
  const submittedBoardRef = useRef<Board | null>(null);

  const state: SubmitState =
    result !== null && result.board === board ? result.state : { kind: "idle" };

  const submit = useCallback(async () => {
    if (isGuest) {
      setResult({ board, state: { kind: "skipped" } });
      return;
    }

    setResult({ board, state: { kind: "saving" } });
    try {
      await submitGame(buildGameSubmission(board));
      setResult({ board, state: { kind: "saved" } });
    } catch (error: unknown) {
      const parsedError = handleApiError(error);
      if (parsedError.status === 401) {
        setResult({ board, state: { kind: "skipped" } });
        return;
      }
      setResult({
        board,
        state: { kind: "error", message: parsedError.message },
      });
    }
  }, [board, isGuest]);

  useEffect(() => {
    if (board.status !== "over" || submittedBoardRef.current === board) {
      return;
    }
    submittedBoardRef.current = board;
    void submit();
  }, [board, board.status, submit]);

  return { state, retry: submit };
};
