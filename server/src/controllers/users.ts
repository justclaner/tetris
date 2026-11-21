import { Request, Response } from "express";
import { IUser, User } from "../models/User";
import { Error as MongooseError, Types } from "mongoose";
import type { QueryFilter } from "mongoose";
import { signToken } from "../utils/jwt";
import { getHashedString, compareToHash } from "../utils/hash";
import { AuthRequest } from "../utils/types";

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
        filter.username = { $regex: username, $options: "i" };
      }
      if (email) {
        filter.email = { $regex: email, $options: "i" };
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
  } catch (err: unknown) {
    if (err instanceof MongooseError) {
      return res.status(400).json({ error: err.message });
    }
    if (err instanceof Error) {
      return res.status(500).json({ error: err.message });
    }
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
    return res.status(201).json({ user, token });
  } catch (err: unknown) {
    if (err instanceof MongooseError) {
      return res.status(400).json({ error: err.message });
    }
    if (err instanceof Error) {
      return res.status(500).json({ error: err.message });
    }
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

    const isProd = process.env.NODE_ENV === "production";
    res.cookie("jwt_token", token, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? "none" : "lax",
      maxAge: 7 * 24 * 3600 * 1000,
    });

    return res.json({ user, token });
  } catch (err: unknown) {
    if (err instanceof MongooseError) {
      return res.status(400).json({ error: err.message });
    }
    if (err instanceof Error) {
      return res.status(500).json({ error: err.message });
    }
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
  } catch (err: unknown) {
    if (err instanceof MongooseError) {
      return res.status(400).json({ error: err.message });
    }
    if (err instanceof Error) {
      return res.status(500).json({ error: err.message });
    }
  }
};

export const deleteUser = async (req: AuthRequest, res: Response) => {
  const userId = req.userId;
  try {
    const result = await User.deleteOne({ _id: userId });
    return res.status(200).json(result);
  } catch (err: unknown) {
    if (err instanceof MongooseError) {
      return res.status(400).json({ error: err.message });
    }
    if (err instanceof Error) {
      return res.status(500).json({ error: err.message });
    }
  }
};
