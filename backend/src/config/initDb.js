import { ensureDatabase, testConnection } from "./db.js";
import {
  createBusinessesTable,
  createBranchesTable,
} from "../models/businessModel.js";
import { createUsersTable } from "../models/userModel.js";

export async function initDb() {
  await ensureDatabase();
  await testConnection();
  await createBusinessesTable();
  await createBranchesTable();
  await createUsersTable();
}
