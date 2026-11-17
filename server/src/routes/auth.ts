import { Router } from "express";
import { register, login } from "../controllers/auth";
import { requireAuth } from "../middleware/auth";

const router = Router();
router.post("/register", register);
router.post("/login", login);
export default router;
