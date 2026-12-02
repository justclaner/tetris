import request from "supertest";
import { describe, expect, it } from "vitest";

import app from "../src/app";
import { clearDatabase } from "../src/clear";
import { Game } from "../src/models/Game";
import { User } from "../src/models/User";

import { makeUser, stats } from "./helpers";

describe("clearDatabase", () => {
  it("deletes every document and returns the collection names", async () => {
    const { auth } = await makeUser();
    await request(app)
      .post("/api/games/create")
      .set("Authorization", auth)
      .send({
        mode: "sprint40",
        endReason: "completed",
        seed: 1,
        stats: stats(),
      });
    expect(await User.countDocuments()).toBe(1);
    expect(await Game.countDocuments()).toBe(1);

    const clearedNames = await clearDatabase();

    expect(clearedNames).toEqual(expect.arrayContaining(["users", "games"]));
    expect(await User.countDocuments()).toBe(0);
    expect(await Game.countDocuments()).toBe(0);
  });

  it("keeps indexes", async () => {
    await clearDatabase();
    const indexes = await User.collection.indexes();
    expect(indexes.length).toBeGreaterThan(1); // _id plus the unique fields
  });
});
