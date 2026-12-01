import { Request, Response, CookieOptions } from "express";
import { IUser, User } from "../models/User";
import { Error as MongooseError, Types } from "mongoose";
import type { QueryFilter } from "mongoose";
import { signToken } from "../utils/jwt";
import { getHashedString, compareToHash } from "../utils/hash";
import { AuthRequest } from "../utils/types";
import { sendError } from "../utils/errors";

const AUTH_COOKIE_NAME = "jwt_token";
const AUTH_COOKIE_MAX_AGE_MS = 7 * 24 * 3600 * 1000;

const getAuthCookieOptions = (): CookieOptions => {
  const isProduction = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
  };
};

const setAuthCookie = (res: Response, token: string): void => {
  res.cookie("jwt_token", token, {
    ...getAuthCookieOptions(),
    maxAge: AUTH_COOKIE_MAX_AGE_MS,
  });
};

const escapeRegex = (text: string): string =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

interface GetUsersRequestQueryParams {
  id?: Types.ObjectId;
  username?: string;
  email?: string;
  page?: string;
  perPage?: string;
}

export const getUsers = async (
  req: Request<{}, any, any, GetUsersRequestQueryParams>,
  res: Response,
) => {
  const { id, username, email, page = "1", perPage = "50" } = req.query;
  try {
    const filter: QueryFilter<IUser> = {};
    if (id) {
      filter._id = id;
    } else {
      if (username) {
        filter.username = { $regex: escapeRegex(username), $options: "i" };
      }
      if (email) {
        filter.email = { $regex: escapeRegex(email), $options: "i" };
      }
    }

    const pageNum = Math.max(1, parseInt(page, 10));
    const limit = Math.max(1, parseInt(perPage, 10));
    const offset = (pageNum - 1) * limit;
    const users = await User.find(filter)
      .sort({ createdAt: -1 })
      .skip(offset)
      .limit(limit)
      .exec();

    return res.json(users);
  } catch (error: unknown) {
    return sendError(res, error);
  }
};

interface RegisterUserBody {
  username: string;
  email: string;
  password: string;
}
export const registerUser = async (
  req: Request<{}, any, RegisterUserBody>,
  res: Response,
) => {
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
    const existingUser = await User.findOne({ username: username });
    if (existingUser) {
      return res.status(400).json({ error: "Username taken!" });
    }

    const hash = await getHashedString(password);
    const user = await User.create({ username, email, password: hash });
    const token = signToken(user.id);
    setAuthCookie(res, token);
    return res.status(201).json({ user, token });
  } catch (error: unknown) {
    return sendError(res, error);
  }
};

export const loginUser = async (req: Request, res: Response) => {
  const { username, password } = req.body ?? {};

  if (typeof username !== "string" || typeof password !== "string") {
    return res.status(400).json({ error: "Missing username or password" });
  }

  try {
    const user = await User.findOne({ username: username }).select("+password");
    const ok = user ? await compareToHash(password, user.password) : false;
    if (!user || !ok) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = signToken(user.id);

    setAuthCookie(res, token);

    return res.json({ user, token });
  } catch (error: unknown) {
    return sendError(res, error);
  }
};

interface UpdateUserBody {
  username?: string;
  email?: string;
}

// Requires jwt authentication
export const updateUser = async (
  req: AuthRequest<{}, any, UpdateUserBody>,
  res: Response,
) => {
  const userId = req.userId;
  if (!userId) {
    return res.status(403).json({ error: "Not authenticated!" });
  }

  const { username, email } = req.body || {};
  try {
    const user = await User.findById(userId);
    if (!user) {
      return res.status(400).json({ error: "User not found!" });
    }

    // quick return
    if (!username && !email) {
      return res.status(200).json(user);
    }

    if (username && username !== user.username) {
      const existingUser = await User.findOne({ username: username });
      if (existingUser) {
        return res.status(400).json({ error: "Username taken!" });
      }

      user.username = username;
    }

    if (email) {
      user.email = email;
    }

    await user.save();
    return res.status(200).json(user);
  } catch (error: unknown) {
    return sendError(res, error);
  }
};

export const deleteUser = async (req: AuthRequest, res: Response) => {
  const userId = req.userId;
  try {
    const result = await User.deleteOne({ _id: userId });
    return res.status(200).json(result);
  } catch (error: unknown) {
    return sendError(res, error);
  }
};

// Authentication

// Requires jwt authentication.
// The client uses this instead of `document.cookie` because of `httpOnly` on the cookie
export const getCurrentUser = async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      // e.g. the account was deleted but the cookie is still valid
      return res.status(401).json({ error: "User not found" });
    }
    return res.json(user);
  } catch (error: unknown) {
    return sendError(res, error);
  }
};

export const logoutUser = (_req: Request, res: Response) => {
  res.clearCookie(AUTH_COOKIE_NAME, getAuthCookieOptions());
  return res.status(200).json({ ok: true });
};
