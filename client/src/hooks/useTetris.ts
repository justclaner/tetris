import { useCallback, useEffect, useReducer, useRef } from "react";

import {
  type BoardConfig,
  DEFAULT_BOARD_CONFIG,
  DEFAULT_HANDLING_CONFIG,
  type GameMode,
  type HandlingConfig,
} from "../game/constants";

import {
  type Controls,
  DEFAULT_CONTROLS,
  getActionForCode,
} from "../game/controls";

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

// Modes where pressing the restart key abandons the run (nothing is saved)
const RESTARTABLE_MODES: readonly GameMode[] = ["sprint40", "endless"];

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
  controls: Controls = DEFAULT_CONTROLS,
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

  const controlsRef = useRef<Controls>(controls);
  controlsRef.current = controls;

  // `restart` is recreated every time `config` or `mode` is updated
  const restart = useCallback(() => {
    boardRef.current = createBoard({ config, mode });
    render();
  }, [config, mode]);

  // Restart key: only in modes where abandoning a run is allowed.
  // The abandoned board never reaches "over", so useSubmitGame never saves it.
  const quickRestart = useCallback(() => {
    if (RESTARTABLE_MODES.includes(mode)) {
      restart();
    }
  }, [mode, restart]);
  const quickRestartRef = useRef(quickRestart);
  quickRestartRef.current = quickRestart;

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
      // Leave browser shortcuts alone (e.g. Ctrl+R must still reload the page)
      if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }

      const action = getActionForCode(controlsRef.current, event.code);
      if (action === null) {
        return;
      }

      const board = boardRef.current!;
      switch (action) {
        case "moveLeft":
          if (!event.repeat) {
            pressDirection(-1);
          }
          break;
        case "moveRight":
          if (!event.repeat) {
            pressDirection(1);
          }
          break;
        case "softDrop":
          setSoftDrop(board, true);
          break;
        case "rotateCW":
          if (!event.repeat) {
            rotate(board, false);
          }
          break;
        case "rotateCCW":
          if (!event.repeat) {
            rotate(board, true);
          }
          break;
        case "hardDrop":
          if (!event.repeat) {
            hardDrop(board);
          }
          break;
        case "hold":
          if (!event.repeat) {
            hold(board);
          }
          break;
        case "pause":
          if (!event.repeat) {
            togglePause(board);
          }
          break;
        case "restart":
          if (!event.repeat) {
            quickRestartRef.current();
          }
          break;
      }
      event.preventDefault();
    };

    const onKeyUp = (event: KeyboardEvent) => {
      const action = getActionForCode(controlsRef.current, event.code);
      if (action === "moveLeft") {
        releaseDirection(-1);
      } else if (action === "moveRight") {
        releaseDirection(1);
      } else if (action === "softDrop") {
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
