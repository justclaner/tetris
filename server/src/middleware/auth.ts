import { Response, NextFunction } from "express";

import { verifyToken } from "../utils/jwt";
import { AuthRequest } from "../utils/types";

const BEARER_PREFIX = "Bearer ";

export function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  const header = req.headers.authorization;
  const bearerToken = header?.startsWith(BEARER_PREFIX)
    ? header.slice(BEARER_PREFIX.length)
    : undefined;
  const token = bearerToken ?? req.cookies?.jwt_token;
  if (!token) {
    return res.status(401).json({ error: "Missing token" });
  }

  try {
    const { userId } = verifyToken(token);
    req.userId = userId;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}
