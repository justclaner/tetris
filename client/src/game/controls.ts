// Keep in sync with server/src/models/Settings.ts
export const CONTROL_ACTIONS = [
  "moveLeft",
  "moveRight",
  "softDrop",
  "rotateCW",
  "rotateCCW",
  "hardDrop",
  "hold",
  "pause",
  "restart",
] as const;
export type ControlAction = (typeof CONTROL_ACTIONS)[number];

// Each action maps to the KeyboardEvent.code values that trigger it
export type Controls = Record<ControlAction, string[]>;

export const MAX_KEYS_PER_ACTION = 2;

export const DEFAULT_CONTROLS: Controls = {
  moveLeft: ["ArrowLeft"],
  moveRight: ["ArrowRight"],
  softDrop: ["ArrowDown"],
  rotateCW: ["ArrowUp", "KeyX"],
  rotateCCW: ["KeyZ"],
  hardDrop: ["Space"],
  hold: ["KeyC", "ShiftLeft"],
  pause: ["KeyP", "Escape"],
  restart: ["KeyR"],
};

export const ACTION_LABELS: Record<ControlAction, string> = {
  moveLeft: "Move Left",
  moveRight: "Move Right",
  softDrop: "Soft Drop",
  rotateCW: "Rotate Clockwise",
  rotateCCW: "Rotate Counter-Clockwise",
  hardDrop: "Hard Drop",
  hold: "Hold",
  pause: "Pause",
  restart: "Restart",
};

export const getActionForCode = (
  controls: Controls,
  code: string,
): ControlAction | null => {
  for (const action of CONTROL_ACTIONS) {
    if (controls[action].includes(code)) {
      return action;
    }
  }
  return null;
};

const KEY_LABEL_OVERRIDES: Record<string, string> = {
  ArrowLeft: "←",
  ArrowRight: "→",
  ArrowUp: "↑",
  ArrowDown: "↓",
  ShiftLeft: "Left Shift",
  ShiftRight: "Right Shift",
};

// "KeyR" -> "R", "Digit1" -> "1", "ArrowLeft" -> "←"
export const formatKeyCode = (code: string): string => {
  const override = KEY_LABEL_OVERRIDES[code];
  if (override !== undefined) {
    return override;
  }
  if (code.startsWith("Key")) {
    return code.slice(3);
  }
  if (code.startsWith("Digit")) {
    return code.slice(5);
  }
  return code;
};
