import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "./config/db";
import { User } from "./models/User";
import { Game, IGame, Stats } from "./models/Game";

export interface SeedOptions {
  users?: number;
  games?: number;
}

const stats = (i: number, lines: number): Stats => ({
  lines,
  score: lines * 100,
  timeMs: 60_000 + i * 1000,
});

// Wipes users + games, then inserts:
//   users: user1..userN, user{n}@example.com, password pass{n}
//   games: cycle through sprint (completed), endless, sprint (quit),
//          versus vs CPU, versus vs another user (human match)
//          games are assigned to users round-robin
export const seedDatabase = async ({
  users: userCount = 5,
  games: gameCount = 20,
}: SeedOptions = {}) => {
  if (gameCount > 0 && userCount < 1) {
    throw new Error("Seeding games requires at least 1 user");
  }

  await Game.deleteMany({});
  await User.deleteMany({});

  const userDocs = [];
  for (let n = 1; n <= userCount; n++) {
    userDocs.push({
      username: `user${n}`,
      email: `user${n}@example.com`,
      // low cost factor keeps seeding fast; compare() works with any cost
      password: await bcrypt.hash(`pass${n}`, 4),
    });
  }
  const users = await User.insertMany(userDocs);

  const gameDocs: IGame[] = [];
  for (let i = 0; i < gameCount; i++) {
    const n = i + 1;
    const a = users[i % users.length]._id;
    let kind = i % 5;
    if (kind === 4 && users.length < 2) {
      kind = 3; // human match needs 2 users
    }

    switch (kind) {
      case 0:
        gameDocs.push({
          mode: "sprint40",
          endReason: "completed",
          seed: n,
          players: [{ kind: "user", userId: a, stats: stats(i, 40) }],
        });
        break;
      case 1:
        gameDocs.push({
          mode: "endless",
          endReason: "topout",
          seed: n,
          players: [{ kind: "user", userId: a, stats: stats(i, 100) }],
        });
        break;
      case 2:
        gameDocs.push({
          mode: "sprint40",
          endReason: "quit",
          seed: n,
          players: [{ kind: "user", userId: a, stats: stats(i, 20) }],
        });
        break;
      case 3:
        gameDocs.push({
          mode: "versus",
          endReason: "topout",
          seed: n,
          players: [
            { kind: "user", userId: a, won: true, stats: stats(i, 60) },
            { kind: "cpu", cpuLevel: (i % 10) + 1, stats: stats(i, 45) },
          ],
        });
        break;
      case 4: {
        const b = users[(i + 1) % users.length]._id;
        gameDocs.push({
          matchId: `seed-match-${n}`,
          mode: "versus",
          endReason: "topout",
          seed: n,
          players: [
            { kind: "user", userId: a, won: true, stats: stats(i, 70) },
            { kind: "user", userId: b, won: false, stats: stats(i, 55) },
          ],
        });
        break;
      }
    }
  }
  const games = await Game.insertMany(gameDocs);

  return { users, games };
};

// CLI: npm run seed -- --users=10 --games=50
const readNumberArg = (name: string): number | undefined => {
  const arg = process.argv.find((a) => a.startsWith(`--${name}=`));
  if (!arg) {
    return undefined;
  }
  const value = Number(arg.split("=")[1]);
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`--${name} must be a non-negative integer`);
  }
  return value;
};

const main = async () => {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Can't seed in production!");
  }
  await connectDB();
  const { users, games } = await seedDatabase({
    users: readNumberArg("users"),
    games: readNumberArg("games"),
  });
  console.log(`Seeded ${users.length} users and ${games.length} games`);
};

// only run when executed directly (not when imported by tests)
if (typeof require !== "undefined" && require.main === module) {
  main()
    .catch((err) => {
      console.error(err);
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
}
