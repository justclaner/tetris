import type { Response } from "supertest";
import { User } from "../src/models/User";
import { signToken } from "../src/utils/jwt";

// Returns a user with fields for authentication
export const makeUser = async (name = "alice") => {
  const user = await User.create({
    username: name,
    email: `${name}@example.com`,
    password: "not-a-real-hash",
  });
  const token = signToken(user.id);
  return {
    user,
    token,
    auth: `Bearer ${token}`, // value for the Authorization header
    cookie: `jwt_token=${token}`, // value for the Cookie header
  };
};

// Returns the raw Set-Cookie header for the auth cookie, if the response set one
export const findAuthCookie = (response: Response): string | undefined => {
  const setCookieHeaders = response.headers["set-cookie"] as unknown as
    | string[]
    | undefined;
  return setCookieHeaders?.find((header) => header.startsWith("jwt_token="));
};

type StatsOverrides = Partial<
  Record<"score" | "lines" | "timeMs" | "pieces", number>
>;

export const stats = (overrides: StatsOverrides = {}) => ({
  score: 1000,
  lines: 40,
  timeMs: 60_000,
  pieces: 100,
  ...overrides,
});
