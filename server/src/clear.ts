import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "./config/db";

// Deletes every document in every collection (indexes are kept).
// Uses the live collection list, so new models are covered automatically.
export const clearDatabase = async () => {
  const db = mongoose.connection.db;
  if (!db) {
    throw new Error("Not connected to the database");
  }

  const collections = await db.listCollections().toArray();
  for (const { name } of collections) {
    await db.collection(name).deleteMany({});
  }
  return collections.map((c) => c.name);
};

const main = async () => {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to clear the database in production");
  }
  await connectDB();
  const names = await clearDatabase();
  console.log(`Cleared ${names.length} collections: ${names.join(", ")}`);
};

if (typeof require !== "undefined" && require.main === module) {
  main()
    .catch((err) => {
      console.error(err);
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
}
