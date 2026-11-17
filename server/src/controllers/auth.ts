import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { signToken } from "../utils/jwt";
import { User } from "../models/User";

const SALT_ROUNDS = 12;

export async function register(req: Request, res: Response) {
  const { username, email, password } = req.body ?? {};

  if (
    typeof username !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string"
  ) {
    return res
      .status(400)
      .json({ error: "Missing username, email, or password" });
  }
  if (password.length < 8) {
    return res
      .status(400)
      .json({ error: "Password must be at least 8 characters" });
  }

  try {
    const hash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await User.create({ username, email, password: hash });
    const token = signToken(user.id);
    return res.status(201).json({ user, token });
  } catch (err: any) {
    // 11000 is MongoDB's duplicate key error code
    if (err.code === 11000) {
      return res.status(409).json({ error: "Username or email already taken" });
    }
    if (err.name === "ValidationError") {
      return res.status(400).json({ error: err.message });
    }
    throw err;
  }
}

export async function login(req: Request, res: Response) {
  const { email, password } = req.body ?? {};

  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ error: "Missing email or password" });
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select(
    "+password",
  );
  const ok = user ? await bcrypt.compare(password, user.password) : false;
  if (!user || !ok) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  const token = signToken(user.id);
  return res.json({ user, token });
}
