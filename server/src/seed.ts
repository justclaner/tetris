import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "./config/db";
import { User } from "./models/User";
import {
  Game,
  IGame,
  Stats,
  BoardConfig,
  DEFAULT_BOARD_CONFIG,
} from "./models/Game";

export interface SeedOptions {
  users?: number;
  games?: number;
}

const buildStats = (gameIndex: number, lines: number): Stats => ({
  lines,
  score: lines * 100,
  timeMs: 60_000 + gameIndex * 1000,
  pieces: Math.round(lines * 2.5),
});

// Every sixth game uses a narrower board so per-board-size queries have data
const buildBoardConfig = (gameIndex: number): BoardConfig => {
  if (gameIndex % 6 === 5) {
    return { width: 8, height: 20 };
  }
  return { ...DEFAULT_BOARD_CONFIG };
};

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
  for (let userNumber = 1; userNumber <= userCount; userNumber++) {
    userDocs.push({
      username: `user${userNumber}`,
      email: `user${userNumber}@example.com`,
      // low cost factor keeps seeding fast; compare() works with any cost
      password: await bcrypt.hash(`pass${userNumber}`, 4),
    });
  }
  const users = await User.insertMany(userDocs);

  const gameDocs: IGame[] = [];
  for (let gameIndex = 0; gameIndex < gameCount; gameIndex++) {
    const gameNumber = gameIndex + 1;
    const primaryUserId = users[gameIndex % users.length]._id;
    const boardConfig = buildBoardConfig(gameIndex);
    let gameKind = gameIndex % 5;
    if (gameKind === 4 && users.length < 2) {
      gameKind = 3; // human match needs 2 users
    }

    switch (gameKind) {
      case 0:
        gameDocs.push({
          mode: "sprint40",
          endReason: "completed",
          seed: gameNumber,
          boardConfig,
          players: [
            {
              kind: "user",
              userId: primaryUserId,
              stats: buildStats(gameIndex, 40),
            },
          ],
        });
        break;
      case 1:
        gameDocs.push({
          mode: "endless",
          endReason: "topout",
          seed: gameNumber,
          boardConfig,
          players: [
            {
              kind: "user",
              userId: primaryUserId,
              stats: buildStats(gameIndex, 100),
            },
          ],
        });
        break;
      case 2:
        gameDocs.push({
          mode: "sprint40",
          endReason: "quit",
          seed: gameNumber,
          boardConfig,
          players: [
            {
              kind: "user",
              userId: primaryUserId,
              stats: buildStats(gameIndex, 20),
            },
          ],
        });
        break;
      case 3:
        gameDocs.push({
          mode: "versus",
          endReason: "topout",
          seed: gameNumber,
          boardConfig,
          players: [
            {
              kind: "user",
              userId: primaryUserId,
              won: true,
              stats: buildStats(gameIndex, 60),
            },
            {
              kind: "cpu",
              cpuLevel: (gameIndex % 10) + 1,
              stats: buildStats(gameIndex, 45),
            },
          ],
        });
        break;
      case 4: {
        const opponentUserId = users[(gameIndex + 1) % users.length]._id;
        gameDocs.push({
          matchId: `seed-match-${gameNumber}`,
          mode: "versus",
          endReason: "topout",
          seed: gameNumber,
          boardConfig,
          players: [
            {
              kind: "user",
              userId: primaryUserId,
              won: true,
              stats: buildStats(gameIndex, 70),
            },
            {
              kind: "user",
              userId: opponentUserId,
              won: false,
              stats: buildStats(gameIndex, 55),
            },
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
  const argument = process.argv.find((candidate) =>
    candidate.startsWith(`--${name}=`),
  );
  if (!argument) {
    return undefined;
  }
  const value = Number(argument.split("=")[1]);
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
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
}
