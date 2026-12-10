import pool from "../config/db.js";

try {
  const result = await pool.query(
    `SELECT u.id, u.name, u.email, u.phone, u.role, b.name AS business_name, b.business_type, u.created_at
     FROM users u
     LEFT JOIN businesses b ON b.id = u.business_id
     ORDER BY u.id`,
  );
  console.table(result.rows);
} finally {
  await pool.end();
}
