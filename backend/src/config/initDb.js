import { ensureDatabase, testConnection } from "./db.js";
import {
  createBusinessesTable,
  createBranchesTable,
} from "../models/businessModel.js";
import { createUsersTable } from "../models/userModel.js";
import { createProductsTable } from "../models/productModel.js";
import { seedSampleProducts } from "./seedProducts.js";

export async function initDb() {
  await ensureDatabase();
  await testConnection();
  await createBusinessesTable();
  await createBranchesTable();
  await createUsersTable();
  await createProductsTable();
  await seedSampleProducts();
}
