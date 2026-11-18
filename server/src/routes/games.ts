import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { createGame } from "../controllers/games";

const router = Router();

router.post("/create", createGame);

export default router;
