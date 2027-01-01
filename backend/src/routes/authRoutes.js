import { Router } from "express";
import {
  login,
  logout,
  me,
  register,
} from "../controllers/authController.js";
import {
  forgotPassword,
  resetPassword,
} from "../controllers/passwordController.js";
import { forgotLimiter, resetLimiter } from "../middleware/ratelimit.js";
import { protect } from "../middleware/authMiddleware.js";
import { uploadAvatar } from "../middleware/upload.js";
import { checkFileSignature } from "../middleware/checkFileSignature.js";

const router = Router();

router.post("/register", uploadAvatar, checkFileSignature, register);
router.post("/login", login);
router.post("/logout", logout);
router.post("/forgot-password", forgotLimiter, forgotPassword);
router.post("/reset-password", resetLimiter, resetPassword);
router.get("/me", protect, me);

export default router;
