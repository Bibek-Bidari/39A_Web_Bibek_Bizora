import { ensureDatabase, testConnection } from "./db.js";
import {
  createBusinessesTable,
  createBranchesTable,
} from "../models/businessModel.js";
import { createUsersTable } from "../models/userModel.js";
import { createPasswordResetsTable } from "../models/passwordResetModel.js";
import { createProductsTable } from "../models/productModel.js";
import { createInvoiceTables } from "../models/invoiceModel.js";
import { createPurchasesTable } from "../models/purchaseModel.js";
import { createSuppliersTable } from "../models/supplierModel.js";
import { createCustomerTables } from "../models/customerModel.js";
import { createExpensesTable } from "../models/expenseModel.js";
import { createAccountingTables } from "../models/accountingModel.js";
import { seedSampleProducts } from "./seedProducts.js";

export async function initDb() {
  await ensureDatabase();
  await testConnection();
  await createBusinessesTable();
  await createBranchesTable();
  await createUsersTable();
  await createPasswordResetsTable();
  await createProductsTable();
  await createInvoiceTables();
  await createPurchasesTable();
  await createSuppliersTable();
  await createCustomerTables();
  await createExpensesTable();
  await createAccountingTables();
  await seedSampleProducts();
}
