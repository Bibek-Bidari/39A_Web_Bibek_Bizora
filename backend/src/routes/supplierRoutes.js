import { Router } from "express";
import {
  createSupplier,
  deleteSupplier,
  getSupplierById,
  getSuppliers,
  toggleSupplierStatus,
  updateSupplier,
} from "../controllers/supplierController.js";
import { authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authorize("owner", "accountant", "staff"), getSuppliers);
router.get("/:id", authorize("owner", "accountant", "staff"), getSupplierById);
router.post("/", authorize("owner", "accountant"), createSupplier);
router.put("/:id", authorize("owner", "accountant"), updateSupplier);
router.patch(
  "/:id/status",
  authorize("owner", "accountant"),
  toggleSupplierStatus,
);
router.delete("/:id", authorize("owner"), deleteSupplier);

export default router;
