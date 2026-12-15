import { AppError } from "../utils/appError.js";
import { validateProduct } from "../utils/validator.js";
import * as Product from "../models/productModel.js";

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new AppError("Invalid product id", 400);
  }
  return id;
}

function buildProductPayload(body) {
  return {
    sku: body.sku.trim().toUpperCase(),
    name: body.name.trim(),
    category: body.category.trim(),
    unit: body.unit.trim(),
    costPrice: Number(body.costPrice ?? 0),
    sellingPrice: Number(body.sellingPrice),
    stockQty: Number(body.stockQty ?? 0),
    reorderLevel: Number(body.reorderLevel ?? 5),
  };
}

export async function getProducts(req, res) {
  const { search, category } = req.query;
  const businessId = req.user.business_id;

  const [products, summary] = await Promise.all([
    Product.findAllProducts({ businessId, search, category }),
    Product.getProductSummary(businessId),
  ]);

  res.json({ products, summary });
}

export async function getProductById(req, res) {
  const product = await Product.findProductById(
    parseId(req.params.id),
    req.user.business_id,
  );
  if (!product) {
    throw new AppError("Product not found", 404);
  }
  res.json({ product });
}

export async function createProduct(req, res) {
  const error = validateProduct(req.body);
  if (error) {
    throw new AppError(error, 400);
  }

  try {
    const product = await Product.createProduct({
      ...buildProductPayload(req.body),
      businessId: req.user.business_id,
      branchId: req.user.branch_id,
      createdBy: req.user.id,
    });
    res.status(201).json({ message: "Product created", product });
  } catch (err) {
    if (err.code === "23505") {
      throw new AppError("A product with this SKU already exists", 409);
    }
    throw err;
  }
}

export async function updateProduct(req, res) {
  const id = parseId(req.params.id);
  const error = validateProduct(req.body);
  if (error) {
    throw new AppError(error, 400);
  }

  try {
    const product = await Product.updateProduct(
      id,
      req.user.business_id,
      buildProductPayload(req.body),
    );
    if (!product) {
      throw new AppError("Product not found", 404);
    }
    res.json({ message: "Product updated", product });
  } catch (err) {
    if (err.code === "23505") {
      throw new AppError("A product with this SKU already exists", 409);
    }
    throw err;
  }
}

export async function deleteProduct(req, res) {
  const product = await Product.deleteProduct(
    parseId(req.params.id),
    req.user.business_id,
  );
  if (!product) {
    throw new AppError("Product not found", 404);
  }
  res.json({ message: "Product deleted", product });
}
