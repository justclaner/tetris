import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app";
import { User } from "../src/models/User";
import { makeUser } from "./helpers";

const creds = {
  username: "bob",
  email: "bob@example.com",
  password: "password123",
};

describe("POST /api/users/register", () => {
  it("creates a user and returns a token without the password", async () => {
    const res = await request(app).post("/api/users/register").send(creds);
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTypeOf("string");
    expect(res.body.user.username).toBe("bob");
    expect(res.body.user.password).toBeUndefined();
  });

  it("stores a hashed password", async () => {
    await request(app).post("/api/users/register").send(creds);
    const user = await User.findOne({ username: "bob" }).select("+password");
    expect(user!.password).not.toBe(creds.password);
  });

  it("400s on missing fields", async () => {
    const res = await request(app)
      .post("/api/users/register")
      .send({ username: "x" });
    expect(res.status).toBe(400);
  });

  it("400s on short password", async () => {
    const res = await request(app)
      .post("/api/users/register")
      .send({ ...creds, password: "short" });
    expect(res.status).toBe(400);
  });

  it("400s on duplicate username", async () => {
    await request(app).post("/api/users/register").send(creds);
    const res = await request(app)
      .post("/api/users/register")
      .send({ ...creds, email: "other@example.com" });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/taken/i);
  });
});

describe("POST /api/users/login", () => {
  it("logs in with correct credentials", async () => {
    await request(app).post("/api/users/register").send(creds);
    const res = await request(app)
      .post("/api/users/login")
      .send({ username: "bob", password: "password123" });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTypeOf("string");
    expect(res.body.user.password).toBeUndefined();
  });

  it("401s on wrong password", async () => {
    await request(app).post("/api/users/register").send(creds);
    const res = await request(app)
      .post("/api/users/login")
      .send({ username: "bob", password: "wrongpass1" });
    expect(res.status).toBe(401);
  });

  it("401s on unknown user", async () => {
    const res = await request(app)
      .post("/api/users/login")
      .send({ username: "ghost", password: "password123" });
    expect(res.status).toBe(401);
  });

  it("400s on missing fields", async () => {
    const res = await request(app).post("/api/users/login").send({});
    expect(res.status).toBe(400);
  });
});

describe("GET /api/users", () => {
  it("lists users and never leaks passwords", async () => {
    await makeUser("alice");
    await makeUser("bob");
    const res = await request(app).get("/api/users");
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body.every((u: any) => u.password === undefined)).toBe(true);
  });

  it("filters by username (case-insensitive partial match)", async () => {
    await makeUser("alice");
    await makeUser("bob");
    const res = await request(app).get("/api/users").query({ username: "ALI" });
    expect(res.body.map((u: any) => u.username)).toEqual(["alice"]);
  });

  it("paginates", async () => {
    for (const n of ["a1", "a2", "a3"]) await makeUser(n);
    const res = await request(app)
      .get("/api/users")
      .query({ page: 2, perPage: 2 });
    expect(res.body).toHaveLength(1);
  });
});

describe("PUT /api/users/update", () => {
  it("updates username and email", async () => {
    const { auth } = await makeUser("alice");
    const res = await request(app)
      .put("/api/users/update")
      .set("Authorization", auth)
      .send({ username: "alice2", email: "new@example.com" });
    expect(res.status).toBe(200);
    expect(res.body.username).toBe("alice2");
    expect(res.body.email).toBe("new@example.com");
  });

  it("400s when the username is taken", async () => {
    await makeUser("bob");
    const { auth } = await makeUser("alice");
    const res = await request(app)
      .put("/api/users/update")
      .set("Authorization", auth)
      .send({ username: "bob" });
    expect(res.status).toBe(400);
  });
});

describe("DELETE /api/users/delete", () => {
  it("deletes the authenticated user", async () => {
    const { auth, user } = await makeUser("alice");
    const res = await request(app)
      .delete("/api/users/delete")
      .set("Authorization", auth);
    expect(res.status).toBe(200);
    expect(await User.findById(user.id)).toBeNull();
  });

  it("401s without a token", async () => {
    const res = await request(app).delete("/api/users/delete");
    expect(res.status).toBe(401);
  });
});
