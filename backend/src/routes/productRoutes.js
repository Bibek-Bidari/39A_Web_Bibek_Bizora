import { Router } from "express";
import {
  adjustStock,
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../controllers/productController.js";
import { authorize } from "../middleware/authMiddleware.js";
import { uploadProductImage } from "../middleware/upload.js";
import { checkFileSignature } from "../middleware/checkFileSignature.js";

const router = Router();

router.get("/", authorize("owner", "accountant", "staff"), getProducts);
router.get("/:id", authorize("owner", "accountant", "staff"), getProductById);
router.post(
  "/",
  authorize("owner", "accountant"),
  uploadProductImage,
  checkFileSignature,
  createProduct,
);
router.put(
  "/:id",
  authorize("owner", "accountant"),
  uploadProductImage,
  checkFileSignature,
  updateProduct,
);
router.patch("/:id/stock", authorize("owner", "accountant"), adjustStock);
router.delete("/:id", authorize("owner"), deleteProduct);

export default router;
