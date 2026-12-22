import { Router } from "express";
import {
  createInvoice,
  deleteInvoice,
  getInvoiceById,
  getInvoices,
  reprintInvoice,
  requestModification,
  updateInvoicePayment,
} from "../controllers/invoiceController.js";
import { authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authorize("owner", "accountant", "staff"), getInvoices);
router.get("/:id", authorize("owner", "accountant", "staff"), getInvoiceById);
router.post("/", authorize("owner", "accountant", "staff"), createInvoice);
router.patch(
  "/:id/payment",
  authorize("owner", "accountant", "staff"),
  updateInvoicePayment,
);
router.post(
  "/:id/modification-request",
  authorize("owner", "accountant", "staff"),
  requestModification,
);
router.patch(
  "/:id/reprint",
  authorize("owner", "accountant", "staff"),
  reprintInvoice,
);
router.delete("/:id", authorize("owner", "accountant", "staff"), deleteInvoice);

export default router;
