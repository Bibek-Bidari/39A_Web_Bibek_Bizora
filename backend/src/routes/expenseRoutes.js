import { Router } from "express";
import {
  createExpense,
  deleteExpense,
  getExpenseById,
  getExpenses,
  updateExpense,
} from "../controllers/expenseController.js";
import { authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authorize("owner", "accountant", "staff"), getExpenses);
router.get("/:id", authorize("owner", "accountant", "staff"), getExpenseById);
router.post("/", authorize("owner", "accountant"), createExpense);
router.put("/:id", authorize("owner", "accountant"), updateExpense);
router.delete("/:id", authorize("owner"), deleteExpense);

export default router;
