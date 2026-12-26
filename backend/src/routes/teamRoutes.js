import { Router } from "express";
import {
  getTeam,
  addTeamMember,
  changeTeamRole,
  editTeamMember,
  toggleTeamStatus,
  removeTeamMember,
} from "../controllers/teamController.js";
import { authorize } from "../middleware/authMiddleware.js";
import { uploadAvatar } from "../middleware/upload.js";
import { checkFileSignature } from "../middleware/checkFileSignature.js";

const router = Router();

router.use(authorize("owner"));

router.get("/", getTeam);
router.post("/", uploadAvatar, checkFileSignature, addTeamMember);
router.put("/:id", uploadAvatar, checkFileSignature, editTeamMember);
router.patch("/:id/role", changeTeamRole);
router.patch("/:id/status", toggleTeamStatus);
router.delete("/:id", removeTeamMember);

export default router;
