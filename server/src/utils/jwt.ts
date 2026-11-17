import jwt, { SignOptions } from "jsonwebtoken";

export interface JwtPayload {
  user_id: string;
}

function getSecret(): string {
  const secret = process.env.JWT_TOKEN_SECRET;
  if (!secret) {
    throw new Error("JWT_TOKEN_SECRET is not set");
  }
  return secret;
}

export function signToken(userId: string): string {
  const options: SignOptions = {
    expiresIn: (process.env.JWT_EXPIRES_IN ?? "7d") as SignOptions["expiresIn"],
  };
  return jwt.sign({ user_id: userId }, getSecret(), options);
}

export function verifyToken(token: string): JwtPayload {
  const decoded = jwt.verify(token, getSecret());
  if (typeof decoded === "string" || typeof decoded.user_id !== "string") {
    throw new Error("Invalid token payload");
  }
  return { user_id: decoded.user_id };
}
