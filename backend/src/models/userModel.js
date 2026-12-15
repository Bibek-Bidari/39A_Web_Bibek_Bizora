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
}

const USER_SELECT = `
  u.id,
  u.name,
  u.email,
  u.phone,
  u.role,
  u.business_id,
  u.branch_id,
  u.created_at,
  b.name AS business_name,
  b.business_type,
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
  businessType,
  email,
  phone,
  passwordHash,
}) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const businessResult = await client.query(
      `INSERT INTO businesses (name, business_type, phone)
       VALUES ($1, $2, $3)
       RETURNING id, name, business_type`,
      [businessName, businessType, phone],
    );
    const business = businessResult.rows[0];

    const branchResult = await client.query(
      `INSERT INTO branches (business_id, name, location)
       VALUES ($1, $2, $3)
       RETURNING id, name`,
      [business.id, "Main Branch", "Head Office"],
    );
    const branch = branchResult.rows[0];

    const userResult = await client.query(
      `INSERT INTO users (business_id, branch_id, name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, $5, $6, 'owner')
       RETURNING id, name, email, phone, role, business_id, branch_id, created_at`,
      [business.id, branch.id, name, email, phone, passwordHash],
    );

    await client.query("COMMIT");

    return {
      ...userResult.rows[0],
      business_name: business.name,
      business_type: business.business_type,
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
}) {
  const result = await pool.query(
    `INSERT INTO users (business_id, branch_id, name, email, phone, password_hash, role)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id`,
    [businessId, branchId ?? null, name, email, phone, passwordHash, role],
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
