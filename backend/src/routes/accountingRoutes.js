import { Router } from "express";
import {
  createManualJournal,
  deleteManualJournal,
  getLedger,
  getTrialBalance,
  syncLedger,
} from "../controllers/accountingController.js";
import { authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/ledger", authorize("owner", "accountant"), getLedger);
router.get("/trial-balance", authorize("owner", "accountant"), getTrialBalance);
router.post("/journal", authorize("owner", "accountant"), createManualJournal);
router.post("/sync", authorize("owner", "accountant"), syncLedger);
router.delete("/journal/:id", authorize("owner"), deleteManualJournal);

export default router;
