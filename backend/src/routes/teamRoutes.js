import { Router } from "express";
import {
  getTeam,
  addTeamMember,
  changeTeamRole,
} from "../controllers/teamController.js";
import { authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.use(authorize("owner"));

router.get("/", getTeam);
router.post("/", addTeamMember);
router.patch("/:id/role", changeTeamRole);

export default router;
