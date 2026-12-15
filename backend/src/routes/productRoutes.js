import { Router } from "express";
import {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../controllers/productController.js";
import { authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authorize("owner", "accountant", "staff"), getProducts);
router.get("/:id", authorize("owner", "accountant", "staff"), getProductById);
router.post("/", authorize("owner", "accountant"), createProduct);
router.put("/:id", authorize("owner", "accountant"), updateProduct);
router.delete("/:id", authorize("owner"), deleteProduct);

export default router;
