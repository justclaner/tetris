import { Response } from "express";
import { Error as MongooseError } from "mongoose";

const DUPLICATE_KEY_CODE = 11000;

export const sendError = (
  res: Response,
  error: unknown,
  duplicateMessage = "Resource already exists",
) => {
  if (
    error instanceof Error &&
    "code" in error &&
    error.code === DUPLICATE_KEY_CODE
  ) {
    return res.status(409).json({ error: duplicateMessage });
  }

  if (error instanceof MongooseError) {
    return res.status(400).json({ error: error.message });
  }

  if (error instanceof Error) {
    return res.status(500).json({ error: error.message });
  }

  return res.status(500).json({ error: "Unknown" });
};
