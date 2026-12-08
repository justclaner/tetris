import { Router } from "express";

import { getSettings, updateSettings } from "../controllers/settings";
import { requireAuth } from "../middleware/auth";

const router = Router();

router.get("/", requireAuth, getSettings);
router.put("/", requireAuth, updateSettings);

export default router;
