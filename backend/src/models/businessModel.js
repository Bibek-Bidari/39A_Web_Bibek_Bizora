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

  await pool.query(`
    ALTER TABLE businesses
      ADD COLUMN IF NOT EXISTS trade_name VARCHAR(120),
      ADD COLUMN IF NOT EXISTS entity_structure VARCHAR(80),
      ADD COLUMN IF NOT EXISTS established_date VARCHAR(40),
      ADD COLUMN IF NOT EXISTS calendar_mode VARCHAR(50) DEFAULT 'Bikram Sambat (B.S.) + A.D.',
      ADD COLUMN IF NOT EXISTS province VARCHAR(80),
      ADD COLUMN IF NOT EXISTS district VARCHAR(80),
      ADD COLUMN IF NOT EXISTS municipality VARCHAR(150),
      ADD COLUMN IF NOT EXISTS tax_mode VARCHAR(30) DEFAULT 'pan',
      ADD COLUMN IF NOT EXISTS fiscal_year_start VARCHAR(60) DEFAULT 'Shrawan 1, 2081 B.S.',
      ADD COLUMN IF NOT EXISTS invoice_prefix VARCHAR(40) DEFAULT 'INV-2081/82-',
      ADD COLUMN IF NOT EXISTS starting_sequence INTEGER DEFAULT 1,
      ADD COLUMN IF NOT EXISTS pos_register_label VARCHAR(100) DEFAULT 'Register #01 (Main Counter)',
      ADD COLUMN IF NOT EXISTS currency VARCHAR(40) DEFAULT 'Nepalese Rupee (NPR)',
      ADD COLUMN IF NOT EXISTS opening_cash_drawer NUMERIC(12, 2) DEFAULT 0,
      ADD COLUMN IF NOT EXISTS default_khata_limit NUMERIC(12, 2) DEFAULT 50000,
      ADD COLUMN IF NOT EXISTS enable_fonepay BOOLEAN DEFAULT TRUE,
      ADD COLUMN IF NOT EXISTS enable_low_stock_alerts BOOLEAN DEFAULT TRUE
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
       b.trade_name,
       b.entity_structure,
       b.business_type,
       b.phone AS business_phone,
       b.province,
       b.district,
       b.municipality,
       b.tax_mode,
       b.vat_number,
       b.fiscal_year_start,
       b.invoice_prefix,
       b.starting_sequence,
       b.pos_register_label,
       b.currency,
       b.calendar_mode,
       b.opening_cash_drawer::float8 AS opening_cash_drawer,
       b.default_khata_limit::float8 AS default_khata_limit,
       b.enable_fonepay,
       b.enable_low_stock_alerts,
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
