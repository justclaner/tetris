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
