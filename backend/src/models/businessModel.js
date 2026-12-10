import pool from "../config/db.js";

export async function createBusinessesTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS businesses (
      id SERIAL PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      business_type VARCHAR(50) NOT NULL DEFAULT 'Retail Shop',
      phone VARCHAR(30) NOT NULL,
      vat_number VARCHAR(50),
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);
}

export async function createBranchesTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS branches (
      id SERIAL PRIMARY KEY,
      business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
      name VARCHAR(100) NOT NULL DEFAULT 'Main Branch',
      location VARCHAR(150) NOT NULL DEFAULT 'Head Office',
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);
}

export async function findBusinessOverviewByUserId(userId) {
  const userBusiness = await pool.query(
    `SELECT
       b.id AS business_id,
       b.name AS business_name,
       b.business_type,
       b.phone AS business_phone,
       b.vat_number,
       b.created_at AS business_created_at
     FROM users u
     JOIN businesses b ON b.id = u.business_id
     WHERE u.id = $1`,
    [userId],
  );

  const business = userBusiness.rows[0];
  if (!business) {
    return null;
  }

  const branchesResult = await pool.query(
    `SELECT id, name, location, created_at
     FROM branches
     WHERE business_id = $1
     ORDER BY id`,
    [business.business_id],
  );

  const teamResult = await pool.query(
    `SELECT COUNT(*)::int AS total_users
     FROM users
     WHERE business_id = $1`,
    [business.business_id],
  );

  return {
    business,
    branches: branchesResult.rows,
    teamCount: teamResult.rows[0]?.total_users ?? 1,
  };
}
