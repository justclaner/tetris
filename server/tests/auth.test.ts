import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app";
import { signToken, verifyToken } from "../src/utils/jwt";
import { getHashedString, compareToHash } from "../src/utils/hash";
import { makeUser } from "./helpers";

describe("jwt utils", () => {
  it("round-trips a userId", () => {
    expect(verifyToken(signToken("abc123"))).toEqual({ userId: "abc123" });
  });
  it("rejects garbage", () => {
    expect(() => verifyToken("nope")).toThrow();
  });
});

describe("hash utils", () => {
  it("hashes and compares", async () => {
    const h = await getHashedString("secret-pw");
    expect(h).not.toBe("secret-pw");
    expect(await compareToHash("secret-pw", h)).toBe(true);
    expect(await compareToHash("wrong", h)).toBe(false);
  });
});

describe("requireAuth middleware", () => {
  it("rejects a missing token", async () => {
    const res = await request(app).put("/api/users/update").send({});
    expect(res.status).toBe(401);
  });
  it("rejects an invalid token", async () => {
    const res = await request(app)
      .put("/api/users/update")
      .set("Authorization", "Bearer garbage")
      .send({});
    expect(res.status).toBe(401);
  });
  it("accepts a valid token", async () => {
    const { auth } = await makeUser();
    const res = await request(app)
      .put("/api/users/update")
      .set("Authorization", auth)
      .send({});
    expect(res.status).toBe(200);
  });
});

describe("health", () => {
  it("returns ok", async () => {
    const res = await request(app).get("/api/health");
    expect(res.body).toEqual({ ok: true });
  });
});

describe("requireAuth middleware (cookie)", () => {
  it("accepts a valid jwt_token cookie", async () => {
    const { cookie } = await makeUser();
    const response = await request(app)
      .put("/api/users/update")
      .set("Cookie", cookie)
      .send({});
    expect(response.status).toBe(200);
  });

  it("rejects an invalid cookie", async () => {
    const response = await request(app)
      .put("/api/users/update")
      .set("Cookie", "jwt_token=garbage")
      .send({});
    expect(response.status).toBe(401);
  });

  it("prefers a valid Authorization header over a bad cookie", async () => {
    const { auth } = await makeUser();
    const response = await request(app)
      .put("/api/users/update")
      .set("Authorization", auth)
      .set("Cookie", "jwt_token=garbage")
      .send({});
    expect(response.status).toBe(200);
  });
});
