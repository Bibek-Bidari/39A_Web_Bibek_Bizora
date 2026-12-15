import pool from "../config/db.js";

try {
  await pool.query(
    "DROP TABLE IF EXISTS products, users, branches, businesses CASCADE",
  );
  console.log(
    "Bizora tables dropped. Restart the server to create them again.",
  );
} finally {
  await pool.end();
}
