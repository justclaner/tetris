import { Response, NextFunction } from "express";
import { verifyToken } from "../utils/jwt";
import { AuthRequest } from "../utils/types";

export function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing token" });
  }

  const token =
    req.cookies?.jwt_token ??
    (header?.startsWith("Bearer ") ? header.slice(7) : undefined);
  if (!token) {
    return res.status(401).json({ error: "Missing token" });
  }

  try {
    const { userId } = verifyToken(header.slice(7)); // ("Bearer ").length == 7
    req.userId = userId;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}
