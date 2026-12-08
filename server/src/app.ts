import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import { connectDB } from "./config/db";

import userRoutes from "./routes/users";
import gameRoutes from "./routes/games";
import settingsRoutes from "./routes/settings";

const app = express();
app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
    exposedHeaders: ["X-Total-Count"], // set in routes that return a list of objects
  }),
);
app.use(express.json());
app.use(cookieParser());

app.use(async (_req, _res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.use("/api/users", userRoutes);
app.use("/api/games", gameRoutes);
app.use("/api/settings", settingsRoutes);

export default app;
