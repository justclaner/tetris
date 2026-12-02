import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app";
import { Game } from "../src/models/Game";
import { makeUser, stats } from "./helpers";

const sprint = {
  mode: "sprint40",
  endReason: "completed",
  seed: 123,
  stats: stats(),
};
const create = (auth: string, body: object) =>
  request(app).post("/api/games/create").set("Authorization", auth).send(body);

describe("POST /api/games/create", () => {
  it("401s without a token", async () => {
    const res = await request(app).post("/api/games/create").send(sprint);
    expect(res.status).toBe(401);
  });

  it("creates a solo sprint game", async () => {
    const { auth, user } = await makeUser();
    const res = await create(auth, sprint);
    expect(res.status).toBe(201);
    expect(res.body.mode).toBe("sprint40");
    expect(res.body.players).toHaveLength(1);
    expect(res.body.players[0].userId).toBe(user.id);
  });

  it.each([
    ["mode", { ...sprint, mode: "bogus" }],
    ["endReason", { ...sprint, endReason: "bogus" }],
    ["seed", { ...sprint, seed: 1.5 }],
    ["stats", { ...sprint, stats: { score: -1, lines: 0, timeMs: 0 } }],
    ["matchId", { ...sprint, matchId: "x" }],
  ])("400s on invalid %s", async (_field, body) => {
    const { auth } = await makeUser();
    const res = await create(auth, body);
    expect(res.status).toBe(400);
  });

  it("400s on a completed sprint under 40 lines", async () => {
    const { auth } = await makeUser();
    const res = await create(auth, { ...sprint, stats: stats({ lines: 39 }) });
    expect(res.status).toBe(400);
  });

  it("400s when a non-versus game has opponents", async () => {
    const { auth } = await makeUser();
    const res = await create(auth, {
      ...sprint,
      cpuOpponents: [{ cpuLevel: 3, stats: stats() }],
    });
    expect(res.status).toBe(400);
  });

  it("creates a versus game against a CPU", async () => {
    const { auth } = await makeUser();
    const res = await create(auth, {
      mode: "versus",
      endReason: "topout",
      seed: 5,
      won: true,
      stats: stats(),
      cpuOpponents: [{ cpuLevel: 3, stats: stats({ score: 500 }) }],
    });
    expect(res.status).toBe(201);
    expect(res.body.players).toHaveLength(2);
    expect(res.body.players[1]).toMatchObject({ kind: "cpu", cpuLevel: 3 });
  });

  it("400s on versus with neither cpuOpponents nor matchId", async () => {
    const { auth } = await makeUser();
    const res = await create(auth, {
      mode: "versus",
      endReason: "topout",
      seed: 5,
      stats: stats(),
    });
    expect(res.status).toBe(400);
  });

  it("400s on versus with both cpuOpponents and matchId", async () => {
    const { auth } = await makeUser();
    const res = await create(auth, {
      mode: "versus",
      endReason: "topout",
      seed: 5,
      stats: stats(),
      matchId: "match-12345678",
      cpuOpponents: [{ cpuLevel: 3, stats: stats() }],
    });
    expect(res.status).toBe(400);
  });

  it("400s on a CPU level outside 1-10", async () => {
    const { auth } = await makeUser();
    const res = await create(auth, {
      mode: "versus",
      endReason: "topout",
      seed: 5,
      stats: stats(),
      cpuOpponents: [{ cpuLevel: 11, stats: stats() }],
    });
    expect(res.status).toBe(400);
  });

  describe("human vs human", () => {
    const versus = {
      boardConfig: { width: 8, height: 20 },
      mode: "versus",
      endReason: "topout",
      seed: 9,
      matchId: "match-12345678",
      stats: stats(),
    };

    it("merges both players' submissions into one game", async () => {
      const a = await makeUser("alice");
      const b = await makeUser("bob");
      await create(a.auth, { ...versus, won: true });
      const res = await create(b.auth, { ...versus, won: false });
      expect(res.status).toBe(201);
      expect(res.body.players).toHaveLength(2);
      expect(await Game.countDocuments()).toBe(1);
    });

    it("409s when the same user submits the same match twice", async () => {
      const a = await makeUser("alice");
      await create(a.auth, versus);
      const res = await create(a.auth, versus);
      expect(res.status).toBe(409);
      expect(await Game.countDocuments()).toBe(1);
    });

    it("accepts the auth cookie instead of a Bearer header", async () => {
      const { cookie } = await makeUser();
      const response = await request(app)
        .post("/api/games/create")
        .set("Cookie", cookie)
        .send(sprint);
      expect(response.status).toBe(201);
    });

    it("stores pieces and defaults the board to 10x20", async () => {
      const { auth } = await makeUser();
      const response = await create(auth, sprint);
      expect(response.status).toBe(201);
      expect(response.body.players[0].stats.pieces).toBe(100);
      expect(response.body.boardConfig).toEqual({ width: 10, height: 20 });
    });

    it("defaults pieces to 0 when the client omits it", async () => {
      const { auth } = await makeUser();
      const response = await create(auth, {
        ...sprint,
        stats: { score: 1000, lines: 40, timeMs: 60_000 },
      });
      expect(response.status).toBe(201);
      expect(response.body.players[0].stats.pieces).toBe(0);
    });

    it("stores a custom boardConfig", async () => {
      const { auth } = await makeUser();
      const response = await create(auth, {
        ...sprint,
        boardConfig: { width: 8, height: 24 },
      });
      expect(response.status).toBe(201);
      expect(response.body.boardConfig).toEqual({ width: 8, height: 24 });
    });

    it.each([
      ["width too small", { width: 3, height: 20 }],
      ["width too large", { width: 41, height: 20 }],
      ["non-integer height", { width: 10, height: 20.5 }],
      ["missing height", { width: 10 }],
      ["not an object", "10x20"],
    ])("400s on an invalid boardConfig (%s)", async (_label, boardConfig) => {
      const { auth } = await makeUser();
      const response = await create(auth, { ...sprint, boardConfig });
      expect(response.status).toBe(400);
    });

    it("400s on an endless game that claims to be completed", async () => {
      const { auth } = await makeUser();
      const response = await create(auth, {
        mode: "endless",
        endReason: "completed",
        seed: 7,
        stats: stats(),
      });
      expect(response.status).toBe(400);
    });
  });
});

describe("GET /api/games", () => {
  const seedGames = async () => {
    const a = await makeUser("alice");
    const b = await makeUser("bob");
    await create(a.auth, sprint);
    await create(a.auth, {
      mode: "endless",
      endReason: "topout",
      seed: 7,
      stats: stats(),
    });
    await create(b.auth, { ...sprint, seed: 456 });
    return { a, b };
  };

  it("Fills in defaults for games saved before boardConfig and pieces existed", async () => {
    const { user } = await makeUser();
    const inserted = await Game.collection.insertOne({
      mode: "endless",
      endReason: "topout",
      seed: 1,
      players: [
        {
          kind: "user",
          userId: user._id,
          stats: { score: 1, lines: 1, timeMs: 1 },
        },
      ],
    });
    const response = await request(app)
      .get("/api/games")
      .query({ id: inserted.insertedId.toString() });
    expect(response.body[0].boardConfig).toEqual({ width: 10, height: 20 });
    expect(response.body[0].players[0].stats.pieces).toBe(0);
  });

  it("returns all games, newest first", async () => {
    await seedGames();
    const res = await request(app).get("/api/games");
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(3);
    const times = res.body.map((g: any) => new Date(g.createdAt).getTime());
    expect(times).toEqual([...times].sort((x, y) => y - x));
  });

  it("filters by username", async () => {
    await seedGames();
    const res = await request(app)
      .get("/api/games")
      .query({ username: "alice" });
    expect(res.body).toHaveLength(2);
  });

  it("returns [] for an unknown username", async () => {
    const res = await request(app)
      .get("/api/games")
      .query({ username: "ghost" });
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("filters by mode", async () => {
    await seedGames();
    const res = await request(app).get("/api/games").query({ mode: "endless" });
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].mode).toBe("endless");
  });

  it("400s on an invalid mode", async () => {
    const res = await request(app).get("/api/games").query({ mode: "bogus" });
    expect(res.status).toBe(400);
  });

  it("filters by seed and 400s on a non-integer seed", async () => {
    await seedGames();
    const ok = await request(app).get("/api/games").query({ seed: 456 });
    expect(ok.body).toHaveLength(1);
    const bad = await request(app).get("/api/games").query({ seed: "abc" });
    expect(bad.status).toBe(400);
  });

  it("fetches by id", async () => {
    const { a } = await seedGames();
    const created = await create(a.auth, { ...sprint, seed: 999 });
    const res = await request(app)
      .get("/api/games")
      .query({ id: created.body._id });
    expect(res.body).toHaveLength(1);
    expect(res.body[0]._id).toBe(created.body._id);
  });

  it("paginates", async () => {
    await seedGames();
    const res = await request(app)
      .get("/api/games")
      .query({ page: 2, perPage: 2 });
    expect(res.body).toHaveLength(1);
  });
});

describe("DELETE /api/games/:gameId", () => {
  it("401s without a token", async () => {
    const { auth } = await makeUser();
    const created = await create(auth, sprint);
    const res = await request(app).delete(`/api/games/${created.body._id}`);
    expect(res.status).toBe(401);
  });

  it("stores nothing for a guest (no credentials)", async () => {
    const response = await request(app).post("/api/games/create").send(sprint);
    expect(response.status).toBe(401);
    expect(await Game.countDocuments()).toBe(0);
  });

  it("401s on an invalid auth cookie and stores nothing", async () => {
    const response = await request(app)
      .post("/api/games/create")
      .set("Cookie", "jwt_token=garbage")
      .send(sprint);
    expect(response.status).toBe(401);
    expect(await Game.countDocuments()).toBe(0);
  });

  it("deletes a game", async () => {
    const { auth } = await makeUser();
    const created = await create(auth, sprint);
    const res = await request(app)
      .delete(`/api/games/${created.body._id}`)
      .set("Authorization", auth);
    expect(res.status).toBe(200);
    expect(res.body.deletedCount).toBe(1);
    expect(await Game.countDocuments()).toBe(0);
  });
});
