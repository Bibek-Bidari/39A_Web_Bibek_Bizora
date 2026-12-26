import { Router } from "express";
import { protect } from "../middleware/authMiddleware.js";
import { uploadAvatar } from "../middleware/upload.js";
import { checkFileSignature } from "../middleware/checkFileSignature.js";
import {
  changeMyPassword,
  deleteAvatar,
  getMyProfile,
  updateAvatar,
  updateMyProfile,
} from "../controllers/profileController.js";

const router = Router();

router.use(protect);

router.get("/", getMyProfile);
router.put("/", updateMyProfile);
router.patch("/password", changeMyPassword);
router.put("/avatar", uploadAvatar, checkFileSignature, updateAvatar);
router.post("/avatar", uploadAvatar, checkFileSignature, updateAvatar);
router.delete("/avatar", deleteAvatar);

export default router;
