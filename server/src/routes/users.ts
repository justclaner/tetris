import { Router } from "express";

import {
  getUsers,
  registerUser,
  loginUser,
  updateUser,
  deleteUser,
  getCurrentUser,
  logoutUser,
} from "../controllers/users";

import { requireAuth } from "../middleware/auth";

const router = Router();

router.get("/", getUsers);
router.post("/register", registerUser);
router.post("/login", loginUser);
router.put("/update", requireAuth, updateUser);
router.delete("/delete", requireAuth, deleteUser);
router.get("/current", requireAuth, getCurrentUser);
router.post("/logout", logoutUser);

export default router;
