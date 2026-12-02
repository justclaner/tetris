import { beforeAll, afterAll, afterEach, vi } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

import "../src/models/User";
import "../src/models/Game";

import { clearDatabase } from "../src/clear";

process.env.JWT_TOKEN_SECRET = "test-secret";

// Avoid connecting to the real database
vi.mock("../src/config/db", () => ({ connectDB: async () => {} }));

let mongo: MongoMemoryServer;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  // make sure unique/sparse indexes exist before tests run
  await Promise.all(
    Object.values(mongoose.models).map((model) => model.init()),
  );
});

afterEach(async () => {
  await clearDatabase();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});
