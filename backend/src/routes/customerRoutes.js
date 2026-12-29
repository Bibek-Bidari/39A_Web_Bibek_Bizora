import { Router } from "express";
import {
  addKhataEntry,
  createCustomer,
  deleteCustomer,
  deleteKhataEntry,
  getCustomerById,
  getCustomers,
  toggleCustomerStatus,
  updateCustomer,
} from "../controllers/customerController.js";
import { authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authorize("owner", "accountant", "staff"), getCustomers);
router.get("/:id", authorize("owner", "accountant", "staff"), getCustomerById);
router.post("/", authorize("owner", "accountant", "staff"), createCustomer);
router.put("/:id", authorize("owner", "accountant"), updateCustomer);
router.patch(
  "/:id/status",
  authorize("owner", "accountant"),
  toggleCustomerStatus,
);
router.delete("/:id", authorize("owner"), deleteCustomer);

router.post(
  "/:id/entries",
  authorize("owner", "accountant", "staff"),
  addKhataEntry,
);
router.delete(
  "/:id/entries/:entryId",
  authorize("owner"),
  deleteKhataEntry,
);

export default router;
