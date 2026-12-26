import pool from "../config/db.js";

export const USER_ROLES = ["owner", "accountant", "staff"];

export async function createUsersTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      business_id INTEGER REFERENCES businesses(id) ON DELETE CASCADE,
      branch_id INTEGER REFERENCES branches(id) ON DELETE SET NULL,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      phone VARCHAR(30) NOT NULL,
      password_hash TEXT NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'owner'
        CHECK (role IN ('owner', 'accountant', 'staff')),
      accepted_terms_at TIMESTAMP NOT NULL DEFAULT NOW(),
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);

  await pool.query(`
    ALTER TABLE users
      ADD COLUMN IF NOT EXISTS designation VARCHAR(80) DEFAULT 'Proprietor / Owner',
      ADD COLUMN IF NOT EXISTS citizenship_no VARCHAR(60),
      ADD COLUMN IF NOT EXISTS alternate_phone VARCHAR(30),
      ADD COLUMN IF NOT EXISTS avatar_path TEXT,
      ADD COLUMN IF NOT EXISTS reset_code VARCHAR(12),
      ADD COLUMN IF NOT EXISTS reset_expires_at TIMESTAMP,
      ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE
  `);
}

const USER_SELECT = `
  u.id,
  u.name,
  u.email,
  u.phone,
  u.role,
  u.designation,
  u.alternate_phone,
  u.avatar_path,
  u.is_active,
  u.business_id,
  u.branch_id,
  u.created_at,
  b.name AS business_name,
  b.trade_name,
  b.business_type,
  b.tax_mode,
  b.vat_number,
  br.name AS branch_name
`;

export async function findByEmail(email) {
  const result = await pool.query(
    `SELECT ${USER_SELECT}, u.password_hash
     FROM users u
     LEFT JOIN businesses b ON b.id = u.business_id
     LEFT JOIN branches br ON br.id = u.branch_id
     WHERE u.email = $1`,
    [email],
  );
  return result.rows[0];
}

export async function findByEmailOrPhone(identifier) {
  const normalized = identifier.trim().toLowerCase();
  if (normalized.includes("@")) {
    return findByEmail(normalized);
  }

  let digits = identifier.replace(/\D/g, "");
  if (digits.startsWith("977") && digits.length === 13) {
    digits = digits.slice(3);
  }
  if (!digits) {
    return undefined;
  }

  const result = await pool.query(
    `SELECT ${USER_SELECT}, u.password_hash
     FROM users u
     LEFT JOIN businesses b ON b.id = u.business_id
     LEFT JOIN branches br ON br.id = u.branch_id
     WHERE RIGHT(REGEXP_REPLACE(u.phone, '\\D', '', 'g'), 10) = RIGHT($1, 10)
     ORDER BY u.id
     LIMIT 1`,
    [digits],
  );
  return result.rows[0];
}

export async function findById(id) {
  const result = await pool.query(
    `SELECT ${USER_SELECT}
     FROM users u
     LEFT JOIN businesses b ON b.id = u.business_id
     LEFT JOIN branches br ON br.id = u.branch_id
     WHERE u.id = $1`,
    [id],
  );
  return result.rows[0];
}

export async function createOwnerWithBusiness({
  name,
  businessName,
  tradeName,
  entityStructure,
  businessType,
  establishedDate,
  calendarMode,
  province,
  district,
  municipality,
  taxMode,
  vatNumber,
  fiscalYearStart,
  invoicePrefix,
  startingSequence,
  posRegisterLabel,
  currency,
  openingCashDrawer,
  defaultKhataLimit,
  enableFonepay,
  enableLowStockAlerts,
  branchName,
  branchLocation,
  designation,
  citizenshipNo,
  alternatePhone,
  avatarPath,
  email,
  phone,
  passwordHash,
}) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const businessResult = await client.query(
      `INSERT INTO businesses (
         name, trade_name, entity_structure, business_type, phone,
         established_date, calendar_mode, province, district, municipality,
         tax_mode, vat_number, fiscal_year_start, invoice_prefix, starting_sequence,
         pos_register_label, currency, opening_cash_drawer, default_khata_limit,
         enable_fonepay, enable_low_stock_alerts
       )
       VALUES (
         $1, $2, $3, $4, $5,
         $6, $7, $8, $9, $10,
         $11, $12, $13, $14, $15,
         $16, $17, $18, $19, $20, $21
       )
       RETURNING id, name, trade_name, business_type, tax_mode, vat_number`,
      [
        businessName,
        tradeName || null,
        entityStructure || null,
        businessType,
        phone,
        establishedDate || null,
        calendarMode || "Bikram Sambat (B.S.) + A.D.",
        province || null,
        district || null,
        municipality || null,
        taxMode || "pan",
        vatNumber || null,
        fiscalYearStart || "Shrawan 1, 2081 B.S.",
        invoicePrefix || "INV-2081/82-",
        Number.isInteger(Number(startingSequence)) && Number(startingSequence) >= 1
          ? Number(startingSequence)
          : 1,
        posRegisterLabel || "Register #01 (Main Counter)",
        currency || "Nepalese Rupee (NPR)",
        Number.isFinite(Number(openingCashDrawer)) ? Number(openingCashDrawer) : 0,
        Number.isFinite(Number(defaultKhataLimit)) ? Number(defaultKhataLimit) : 50000,
        enableFonepay !== undefined ? Boolean(enableFonepay) : true,
        enableLowStockAlerts !== undefined ? Boolean(enableLowStockAlerts) : true,
      ],
    );
    const business = businessResult.rows[0];

    const resolvedBranchName = branchName?.trim() || "Main Branch";
    const resolvedLocation =
      branchLocation?.trim() ||
      [municipality, district].filter(Boolean).join(", ") ||
      "Head Office";

    const branchResult = await client.query(
      `INSERT INTO branches (business_id, name, location)
       VALUES ($1, $2, $3)
       RETURNING id, name`,
      [business.id, resolvedBranchName, resolvedLocation],
    );
    const branch = branchResult.rows[0];

    const userResult = await client.query(
      `INSERT INTO users (
         business_id, branch_id, name, email, phone, password_hash, role,
         designation, citizenship_no, alternate_phone, avatar_path, is_active
       )
       VALUES ($1, $2, $3, $4, $5, $6, 'owner', $7, $8, $9, $10, TRUE)
       RETURNING id, name, email, phone, role, designation, alternate_phone, avatar_path, is_active, business_id, branch_id, created_at`,
      [
        business.id,
        branch.id,
        name,
        email,
        phone,
        passwordHash,
        designation?.trim() || "Proprietor / Owner",
        citizenshipNo?.trim() || null,
        alternatePhone?.trim() || null,
        avatarPath || null,
      ],
    );

    await client.query("COMMIT");

    return {
      ...userResult.rows[0],
      business_name: business.name,
      trade_name: business.trade_name,
      business_type: business.business_type,
      tax_mode: business.tax_mode,
      vat_number: business.vat_number,
      branch_name: branch.name,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function findBusinessUsers(businessId) {
  const result = await pool.query(
    `SELECT ${USER_SELECT}
     FROM users u
     LEFT JOIN businesses b ON b.id = u.business_id
     LEFT JOIN branches br ON br.id = u.branch_id
     WHERE u.business_id = $1
     ORDER BY u.id`,
    [businessId],
  );
  return result.rows;
}

export async function findBusinessUserById(userId, businessId) {
  const result = await pool.query(
    `SELECT ${USER_SELECT}
     FROM users u
     LEFT JOIN businesses b ON b.id = u.business_id
     LEFT JOIN branches br ON br.id = u.branch_id
     WHERE u.id = $1 AND u.business_id = $2`,
    [userId, businessId],
  );
  return result.rows[0];
}

export async function createTeamMember({
  businessId,
  branchId,
  name,
  email,
  phone,
  passwordHash,
  role,
  avatarPath,
}) {
  const result = await pool.query(
    `INSERT INTO users (business_id, branch_id, name, email, phone, password_hash, role, avatar_path)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING id`,
    [
      businessId,
      branchId ?? null,
      name,
      email,
      phone,
      passwordHash,
      role,
      avatarPath || null,
    ],
  );
  return findById(result.rows[0].id);
}

export async function updateUserRole({ userId, businessId, role }) {
  const result = await pool.query(
    `UPDATE users
     SET role = $1
     WHERE id = $2 AND business_id = $3
     RETURNING id`,
    [role, userId, businessId],
  );
  if (result.rowCount === 0) {
    return null;
  }
  return findById(result.rows[0].id);
}

export async function updateTeamMember({
  userId,
  businessId,
  name,
  phone,
  role,
  avatarPath,
}) {
  const result = await pool.query(
    `UPDATE users
     SET name = $1,
         phone = $2,
         role = $3,
         avatar_path = COALESCE($4, avatar_path)
     WHERE id = $5 AND business_id = $6
     RETURNING id`,
    [name, phone, role, avatarPath ?? null, userId, businessId],
  );
  if (result.rowCount === 0) {
    return null;
  }
  return findById(result.rows[0].id);
}

export async function setAvatar(userId, avatarPath) {
  const result = await pool.query(
    `UPDATE users SET avatar_path = $1 WHERE id = $2 RETURNING id`,
    [avatarPath, userId],
  );
  if (result.rowCount === 0) {
    return null;
  }
  return findById(result.rows[0].id);
}

export async function updateUserProfile({
  userId,
  name,
  phone,
  designation,
  alternatePhone,
}) {
  const result = await pool.query(
    `UPDATE users
     SET name = $1, phone = $2, designation = $3, alternate_phone = $4
     WHERE id = $5
     RETURNING id`,
    [name, phone, designation || null, alternatePhone || null, userId],
  );
  if (result.rowCount === 0) {
    return null;
  }
  return findById(result.rows[0].id);
}

export async function findPasswordHashById(userId) {
  const result = await pool.query(
    `SELECT id, password_hash FROM users WHERE id = $1`,
    [userId],
  );
  return result.rows[0];
}

export async function updateUserPassword(userId, passwordHash) {
  await pool.query(
    `UPDATE users
     SET password_hash = $1, reset_code = NULL, reset_expires_at = NULL
     WHERE id = $2`,
    [passwordHash, userId],
  );
}

export async function saveResetCode(userId, code, expiresAt) {
  await pool.query(
    `UPDATE users SET reset_code = $1, reset_expires_at = $2 WHERE id = $3`,
    [code, expiresAt, userId],
  );
}

export async function findUserResetInfo(identifier) {
  const user = await findByEmailOrPhone(identifier);
  if (!user) return undefined;
  const result = await pool.query(
    `SELECT id, email, reset_code, reset_expires_at FROM users WHERE id = $1`,
    [user.id],
  );
  return result.rows[0];
}

export async function updateUserActiveStatus({
  userId,
  businessId,
  isActive,
}) {
  const result = await pool.query(
    `UPDATE users
     SET is_active = $1
     WHERE id = $2 AND business_id = $3
     RETURNING id`,
    [Boolean(isActive), userId, businessId],
  );
  if (result.rowCount === 0) {
    return null;
  }
  return findById(result.rows[0].id);
}

export async function deleteTeamMember(userId, businessId) {
  const result = await pool.query(
    `DELETE FROM users
     WHERE id = $1 AND business_id = $2
     RETURNING id, name, email, role, avatar_path`,
    [userId, businessId],
  );
  return result.rows[0];
}
