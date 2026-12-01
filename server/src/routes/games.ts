import { Router } from "express";

import { requireAuth } from "../middleware/auth";
import { createGame, deleteGame, getGames } from "../controllers/games";

const router = Router();

router.get("/", getGames);
router.post("/create", requireAuth, createGame);
router.delete("/:gameId", requireAuth, deleteGame);

export default router;
