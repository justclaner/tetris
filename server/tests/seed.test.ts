import { describe, it, expect } from "vitest";
import { seedDatabase } from "../src/seed";
import { User } from "../src/models/User";
import { Game } from "../src/models/Game";
import { compareToHash } from "../src/utils/hash";

describe("seedDatabase", () => {
  it("seeds the requested number of users and games", async () => {
    await seedDatabase({ users: 3, games: 10 });
    expect(await User.countDocuments()).toBe(3);
    expect(await Game.countDocuments()).toBe(10);
  });

  it("creates users with password pass{n}", async () => {
    await seedDatabase({ users: 2, games: 0 });
    const user = await User.findOne({ username: "user1" }).select("+password");
    expect(await compareToHash("pass1", user!.password)).toBe(true);
    expect(await compareToHash("pass2", user!.password)).toBe(false);
  });

  it("creates human-vs-human games with two distinct players", async () => {
    await seedDatabase({ users: 3, games: 10 });
    const human = await Game.find({ matchId: { $exists: true } });
    expect(human.length).toBe(2);
    for (const g of human) {
      expect(g.players).toHaveLength(2);
      expect(String(g.players[0].userId)).not.toBe(String(g.players[1].userId));
    }
  });

  it("falls back to CPU matches with a single user", async () => {
    await seedDatabase({ users: 1, games: 5 });
    expect(await Game.countDocuments({ matchId: { $exists: true } })).toBe(0);
  });

  it("replaces existing data when run twice", async () => {
    await seedDatabase({ users: 3, games: 10 });
    await seedDatabase({ users: 2, games: 4 });
    expect(await User.countDocuments()).toBe(2);
    expect(await Game.countDocuments()).toBe(4);
  });

  it("rejects games without users", async () => {
    await expect(seedDatabase({ users: 0, games: 5 })).rejects.toThrow();
  });

  it("gives every game a board config and a piece count", async () => {
    await seedDatabase({ users: 2, games: 12 });
    const games = await Game.find();
    for (const game of games) {
      expect(game.boardConfig.width).toBeGreaterThanOrEqual(4);
      expect(game.boardConfig.height).toBeGreaterThanOrEqual(4);
      expect(game.players[0].stats.pieces).toBeGreaterThan(0);
    }
  });

  it("includes some non-default board sizes", async () => {
    await seedDatabase({ users: 2, games: 12 });
    expect(await Game.countDocuments({ "boardConfig.width": 8 })).toBe(2);
  });
});
