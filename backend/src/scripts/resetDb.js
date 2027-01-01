import pool from "../config/db.js";

try {
  await pool.query(
    "DROP TABLE IF EXISTS password_resets, journal_lines, journal_entries, expenses, customer_khata_entries, customers, suppliers, purchases, invoice_items, invoices, products, users, branches, businesses CASCADE",
  );
  console.log(
    "Bizora tables dropped. Restart the server to create them again.",
  );
} finally {
  await pool.end();
}
