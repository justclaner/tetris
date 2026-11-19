import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { createGame, deleteGame, getGames } from "../controllers/games";

const router = Router();

router.get("/", getGames);
router.post("/create", createGame);
router.delete("/:gameId", deleteGame);

export default router;
