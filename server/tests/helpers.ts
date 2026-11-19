import { User } from "../src/models/User";
import { signToken } from "../src/utils/jwt";

export const makeUser = async (name = "alice") => {
  const user = await User.create({
    username: name,
    email: `${name}@example.com`,
    password: "not-a-real-hash",
  });
  return {
    user,
    token: signToken(user.id),
    auth: `Bearer ${signToken(user.id)}`,
  };
};

export const stats = (
  over: Partial<Record<"score" | "lines" | "timeMs", number>> = {},
) => ({
  score: 1000,
  lines: 40,
  timeMs: 60_000,
  ...over,
});
