import { Request, Response, NextFunction } from "express";
import { verifyToken } from "../utils/jwt";

export interface AuthRequest extends Request {
  userId?: string;
}

export function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing token" });
  }

  try {
    const { user_id } = verifyToken(header.slice(7)); // ("Bearer ").length == 7
    req.userId = user_id;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}
