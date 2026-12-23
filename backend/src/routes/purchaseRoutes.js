import { Router } from "express";
import {
  createPurchase,
  deletePurchase,
  downloadPurchaseBill,
  getPurchaseById,
  getPurchases,
  removePurchaseBill,
  updatePurchase,
} from "../controllers/purchaseController.js";
import { authorize } from "../middleware/authMiddleware.js";
import { uploadPurchaseBill } from "../middleware/upload.js";
import { checkFileSignature } from "../middleware/checkFileSignature.js";

const router = Router();

router.get("/", authorize("owner", "accountant", "staff"), getPurchases);
router.get("/:id", authorize("owner", "accountant", "staff"), getPurchaseById);
router.get("/:id/bill", authorize("owner", "accountant", "staff"), downloadPurchaseBill);
router.post(
  "/",
  authorize("owner", "accountant", "staff"),
  uploadPurchaseBill,
  checkFileSignature,
  createPurchase,
);
router.put(
  "/:id",
  authorize("owner", "accountant", "staff"),
  uploadPurchaseBill,
  checkFileSignature,
  updatePurchase,
);
router.delete(
  "/:id/bill",
  authorize("owner", "accountant", "staff"),
  removePurchaseBill,
);
router.delete("/:id", authorize("owner", "accountant", "staff"), deletePurchase);

export default router;
