import { useCallback, useEffect, useReducer, useRef } from "react";
import {
  createBoard,
  hardDrop,
  hold,
  rotate,
  setSoftDrop,
  tick,
  togglePause,
  tryStep,
} from "../game/engine";
import type { Board } from "../game/pieces";

export const useTetris = () => {
  const boardRef = useRef<Board | null>(null);
  if (boardRef.current === null) {
    boardRef.current = createBoard();
  }

  // Get a render() function that forces a state update
  const [, render] = useReducer((n: number) => n + 1, 0);

  // Only create this function once for all re-renders
  const restart = useCallback(() => {
    boardRef.current = createBoard();
    render();
  }, []);

  // Game loop
  useEffect(() => {
    let lastMs = performance.now();
    let requestAnimationFrameId = 0;

    // Call render() each tick (at most 100ms)
    const frame = (now: number) => {
      tick(boardRef.current!, Math.min(now - lastMs, 100));
      lastMs = now;
      render();
      requestAnimationFrameId = requestAnimationFrame(frame);
    };

    // Start the loop
    requestAnimationFrameId = requestAnimationFrame(frame);

    return () => cancelAnimationFrame(requestAnimationFrameId);
  }, []);

  // Register controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const board = boardRef.current!;

      switch (e.code) {
        case "ArrowLeft":
          tryStep(board, -1, 0);
          break;
        case "ArrowRight":
          tryStep(board, 1, 0);
          break;
        case "ArrowDown":
          setSoftDrop(board, true);
          break;
        case "ArrowUp":
        case "KeyX":
          if (!e.repeat) {
            rotate(board, false);
          }
          break;
        case "KeyZ":
          if (!e.repeat) {
            rotate(board, true);
          }
          break;
        case "Space":
          if (!e.repeat) {
            hardDrop(board);
          }
          break;
        case "KeyC":
        case "ShiftLeft":
          if (!e.repeat) {
            hold(board);
          }
          break;
        case "KeyP":
        case "Escape":
          if (!e.repeat) {
            togglePause(board);
          }
          break;
        default:
          return;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "ArrowDown") {
        setSoftDrop(boardRef.current!, false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  return { board: boardRef.current, restart };
};
