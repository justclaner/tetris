import { Schema, model, Types } from "mongoose";

// Keep in sync with client/src/game/controls.ts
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

export const MAX_KEYS_PER_ACTION = 2; // referring to maximum number of keybinds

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

export interface ISettings {
  userId: Types.ObjectId;
  controls: Controls;
}

const keyListField = (action: ControlAction) => ({
  type: [String],
  default: () => [...DEFAULT_CONTROLS[action]],
});

const controlsSchema = new Schema<Controls>(
  {
    moveLeft: keyListField("moveLeft"),
    moveRight: keyListField("moveRight"),
    softDrop: keyListField("softDrop"),
    rotateCW: keyListField("rotateCW"),
    rotateCCW: keyListField("rotateCCW"),
    hardDrop: keyListField("hardDrop"),
    hold: keyListField("hold"),
    pause: keyListField("pause"),
    restart: keyListField("restart"),
  },
  { _id: false },
);

const settingsSchema = new Schema<ISettings>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true, // one settings document per user
    },
    controls: { type: controlsSchema, default: () => ({}) },
  },
  { timestamps: true },
);

export const Settings = model<ISettings>("Settings", settingsSchema);
