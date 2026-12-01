import { useCallback, useEffect, useReducer, useRef } from "react";

import {
  type BoardConfig,
  DEFAULT_BOARD_CONFIG,
  DEFAULT_HANDLING_CONFIG,
  type GameMode,
  type HandlingConfig,
} from "../game/constants";
import {
  createBoard,
  hardDrop,
  hardMove,
  hold,
  rotate,
  setSoftDrop,
  tick,
  togglePause,
  tryStep,
} from "../game/engine";
import type { Board } from "../game/pieces";

type Direction = -1 | 1; // -1 == left, 1 == right

interface HorizontalInput {
  leftHeld: boolean;
  rightHeld: boolean;
  activeDirection: Direction | 0; // most recently pressed key that is still held
  heldMs: number;
  arrAccumulatorMs: number; // accumulated milliseconds until the next ARR move
}

const createFreshInput = (): HorizontalInput => ({
  leftHeld: false,
  rightHeld: false,
  activeDirection: 0,
  heldMs: 0,
  arrAccumulatorMs: 0,
});

export const useTetris = (
  config: BoardConfig = DEFAULT_BOARD_CONFIG,
  handling: HandlingConfig = DEFAULT_HANDLING_CONFIG,
  mode: GameMode = "endless",
) => {
  // Initialize some variables
  const boardRef = useRef<Board | null>(null);
  if (boardRef.current === null) {
    boardRef.current = createBoard({ config, mode });
  }
  const inputRef = useRef<HorizontalInput>(createFreshInput());
  const [, render] = useReducer((renderCount: number) => renderCount + 1, 0);

  // Lets the long-lived game loop see the latest handling settings
  const handlingRef = useRef<HandlingConfig>(handling);
  handlingRef.current = handling;

  // `restart` is recreated every time `config` or `mode` is updated
  const restart = useCallback(() => {
    boardRef.current = createBoard({ config, mode });
    render();
  }, [config, mode]);

  // Game loop (DAS/ARR run here so they're frame-timed)
  useEffect(() => {
    let lastFrameMs = performance.now();
    let animationFrameId = 0;

    const frame = (nowMs: number) => {
      const deltaMs = Math.min(nowMs - lastFrameMs, 100);
      lastFrameMs = nowMs;
      const board = boardRef.current!;
      const input = inputRef.current;
      const { dasMs, arrMs, softDropFactor } = handlingRef.current;

      // Update the board first so a newly spawned piece sees the held inputs this frame
      tick(board, deltaMs, softDropFactor);

      // Handle logic for DAS and ARR
      if (input.activeDirection !== 0 && board.status === "playing") {
        input.heldMs += deltaMs;
        if (input.heldMs >= dasMs) {
          if (arrMs === 0) {
            hardMove(board, input.activeDirection);
          } else {
            input.arrAccumulatorMs += deltaMs;
            while (input.arrAccumulatorMs >= arrMs) {
              input.arrAccumulatorMs -= arrMs;
              if (!tryStep(board, input.activeDirection, 0)) {
                input.arrAccumulatorMs = 0;
                break;
              }
            }
          }
        }
      }

      render();
      animationFrameId = requestAnimationFrame(frame);
    };

    animationFrameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  // Register the controls
  useEffect(() => {
    const pressDirection = (direction: Direction) => {
      const input = inputRef.current;
      if (direction === -1) {
        input.leftHeld = true;
      } else {
        input.rightHeld = true;
      }

      input.activeDirection = direction;
      input.heldMs = 0;
      input.arrAccumulatorMs = 0;

      tryStep(boardRef.current!, direction, 0);
    };

    const releaseDirection = (direction: Direction) => {
      const input = inputRef.current;
      if (direction === -1) {
        input.leftHeld = false;
      } else {
        input.rightHeld = false;
      }

      if (input.activeDirection === direction) {
        // Fall back to the other key if it is still held
        if (input.leftHeld) {
          input.activeDirection = -1;
        } else if (input.rightHeld) {
          input.activeDirection = 1;
        } else {
          input.activeDirection = 0;
        }
        input.heldMs = 0;
        input.arrAccumulatorMs = 0;
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const board = boardRef.current!;
      switch (event.code) {
        case "ArrowLeft":
          if (!event.repeat) {
            pressDirection(-1);
          }
          break;
        case "ArrowRight":
          if (!event.repeat) {
            pressDirection(1);
          }
          break;
        case "ArrowDown":
          setSoftDrop(board, true);
          break;
        case "ArrowUp":
        case "KeyX":
          if (!event.repeat) {
            rotate(board, false);
          }
          break;
        case "KeyZ":
          if (!event.repeat) {
            rotate(board, true);
          }
          break;
        case "Space":
          if (!event.repeat) {
            hardDrop(board);
          }
          break;
        case "KeyC":
        case "ShiftLeft":
          if (!event.repeat) {
            hold(board);
          }
          break;
        case "KeyP":
        case "Escape":
          if (!event.repeat) {
            togglePause(board);
          }
          break;
        default:
          return;
      }
      event.preventDefault();
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === "ArrowLeft") {
        releaseDirection(-1);
      } else if (event.code === "ArrowRight") {
        releaseDirection(1);
      } else if (event.code === "ArrowDown") {
        setSoftDrop(boardRef.current!, false);
      }
    };

    // Avoid stuck keys if the window loses focus mid-hold
    const onBlur = () => {
      inputRef.current = createFreshInput();
      setSoftDrop(boardRef.current!, false);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  return { board: boardRef.current, restart };
};
