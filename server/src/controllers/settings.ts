import { Response } from "express";
import { Types } from "mongoose";

import {
  CONTROL_ACTIONS,
  Controls,
  DEFAULT_CONTROLS,
  MAX_KEYS_PER_ACTION,
  Settings,
} from "../models/Settings";

import { sendError } from "../utils/errors";
import { AuthRequest } from "../utils/types";

const KEY_CODE_PATTERN = /^[A-Za-z0-9]{1,32}$/;

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === "object" && value !== null && !Array.isArray(value);
};

// Returns null unless every action has 1..MAX keys and no key is used twice
// Returns keybinds for all actions where no two actions have the same keybind(s)
const parseControls = (value: unknown): Controls | null => {
  if (!isRecord(value)) {
    return null;
  }

  const usedKeys = new Set<string>();
  const parsed: Partial<Controls> = {};
  for (const action of CONTROL_ACTIONS) {
    const keys = value[action];
    if (
      !Array.isArray(keys) ||
      keys.length < 1 ||
      keys.length > MAX_KEYS_PER_ACTION
    ) {
      return null;
    }

    for (const key of keys) {
      if (
        typeof key !== "string" ||
        !KEY_CODE_PATTERN.test(key) ||
        usedKeys.has(key)
      ) {
        return null;
      }
      usedKeys.add(key);
    }
    parsed[action] = keys;
  }

  return parsed as Controls;
};

// Stored values win; defaults fill anything missing (e.g. actions added later)
const toResponse = (stored: { controls?: Partial<Controls> } | null) => ({
  controls: { ...DEFAULT_CONTROLS, ...stored?.controls },
});

export const getSettings = async (req: AuthRequest, res: Response) => {
  const userId = req.userId;
  if (!userId) {
    return res.status(401).json({ error: "Not authenticated!" });
  }

  try {
    const stored = await Settings.findOne({
      userId: new Types.ObjectId(userId),
    }).lean();
    return res.status(200).json(toResponse(stored));
  } catch (error: unknown) {
    return sendError(res, error);
  }
};

interface UpdateSettingsBody {
  controls?: unknown;
}

export const updateSettings = async (
  req: AuthRequest<{}, any, UpdateSettingsBody>,
  res: Response,
) => {
  const userId = req.userId;
  if (!userId) {
    return res.status(401).json({ error: "Not authenticated!" });
  }

  const body = req.body ?? {};
  const update: { controls?: Controls } = {};

  if (body.controls !== undefined) {
    const controls = parseControls(body.controls);
    if (!controls) {
      return res.status(400).json({
        error: `Invalid 'controls': every action needs 1-${MAX_KEYS_PER_ACTION} unique key codes`,
      });
    }
    update.controls = controls;
  }

  if (Object.keys(update).length === 0) {
    return res.status(400).json({ error: "Nothing to update" });
  }

  try {
    const stored = await Settings.findOneAndUpdate(
      { userId: new Types.ObjectId(userId) },
      { $set: update },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).lean();
    return res.status(200).json(toResponse(stored));
  } catch (error: unknown) {
    return sendError(res, error);
  }
};
