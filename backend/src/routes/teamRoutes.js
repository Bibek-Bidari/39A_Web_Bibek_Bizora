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

const router = Router();

router.use(authorize("owner"));

router.get("/", getTeam);
router.post("/", addTeamMember);
router.put("/:id", editTeamMember);
router.patch("/:id/role", changeTeamRole);
router.patch("/:id/status", toggleTeamStatus);
router.delete("/:id", removeTeamMember);

export default router;
