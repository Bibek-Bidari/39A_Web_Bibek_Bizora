import pool from "../config/db.js";

export async function createSuppliersTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS suppliers (
      id SERIAL PRIMARY KEY,
      business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
      name VARCHAR(120) NOT NULL,
      contact_person VARCHAR(100),
      phone VARCHAR(30) NOT NULL,
      email VARCHAR(255),
      address VARCHAR(200),
      vat_pan_number VARCHAR(30),
      opening_balance NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (opening_balance >= 0),
      notes TEXT,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);

  await pool.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS suppliers_business_name_unique
    ON suppliers (business_id, LOWER(name))
  `);
}

const SUPPLIER_SELECT = `
  s.id,
  s.business_id,
  s.name,
  s.contact_person,
  s.phone,
  s.email,
  s.address,
  s.vat_pan_number,
  s.opening_balance::float8 AS opening_balance,
  s.notes,
  s.is_active,
  s.created_by,
  s.created_at,
  s.updated_at,
  u.name AS created_by_name,
  COALESCE(COUNT(p.id), 0)::int AS purchase_count,
  COALESCE(SUM(p.total_amount), 0)::float8 AS total_billed,
  COALESCE(SUM(p.paid_amount), 0)::float8 AS total_paid,
  COALESCE(SUM(p.total_amount - p.paid_amount), 0)::float8 AS purchase_payable,
  (s.opening_balance + COALESCE(SUM(p.total_amount - p.paid_amount), 0))::float8 AS total_payable
`;

export async function findAllSuppliers({ businessId, search, status } = {}) {
  const conditions = ["s.business_id = $1"];
  const values = [businessId];

  if (status === "active") {
    conditions.push("s.is_active = TRUE");
  } else if (status === "inactive") {
    conditions.push("s.is_active = FALSE");
  }

  if (typeof search === "string" && search.trim()) {
    values.push(`%${search.trim().toLowerCase()}%`);
    conditions.push(
      `(LOWER(s.name) LIKE $${values.length}
        OR LOWER(COALESCE(s.contact_person, '')) LIKE $${values.length}
        OR LOWER(s.phone) LIKE $${values.length}
        OR LOWER(COALESCE(s.email, '')) LIKE $${values.length}
        OR LOWER(COALESCE(s.vat_pan_number, '')) LIKE $${values.length})`,
    );
  }

  const result = await pool.query(
    `SELECT ${SUPPLIER_SELECT}
     FROM suppliers s
     LEFT JOIN users u ON u.id = s.created_by
     LEFT JOIN purchases p
       ON p.business_id = s.business_id
      AND LOWER(TRIM(p.supplier_name)) = LOWER(TRIM(s.name))
     WHERE ${conditions.join(" AND ")}
     GROUP BY s.id, u.name
     ORDER BY s.is_active DESC, LOWER(s.name) ASC, s.id DESC`,
    values,
  );
  return result.rows;
}

export async function findSupplierById(id, businessId) {
  const result = await pool.query(
    `SELECT ${SUPPLIER_SELECT}
     FROM suppliers s
     LEFT JOIN users u ON u.id = s.created_by
     LEFT JOIN purchases p
       ON p.business_id = s.business_id
      AND LOWER(TRIM(p.supplier_name)) = LOWER(TRIM(s.name))
     WHERE s.id = $1 AND s.business_id = $2
     GROUP BY s.id, u.name`,
    [id, businessId],
  );
  return result.rows[0];
}

export async function createSupplier({
  businessId,
  name,
  contactPerson,
  phone,
  email,
  address,
  vatPanNumber,
  openingBalance,
  notes,
  isActive,
  createdBy,
}) {
  const result = await pool.query(
    `INSERT INTO suppliers (
       business_id, name, contact_person, phone, email, address,
       vat_pan_number, opening_balance, notes, is_active, created_by
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING id`,
    [
      businessId,
      name,
      contactPerson || null,
      phone,
      email || null,
      address || null,
      vatPanNumber || null,
      openingBalance,
      notes || null,
      isActive,
      createdBy ?? null,
    ],
  );
  return findSupplierById(result.rows[0].id, businessId);
}

export async function updateSupplier(
  id,
  businessId,
  {
    name,
    contactPerson,
    phone,
    email,
    address,
    vatPanNumber,
    openingBalance,
    notes,
    isActive,
  },
) {
  const result = await pool.query(
    `UPDATE suppliers
     SET name = $1,
         contact_person = $2,
         phone = $3,
         email = $4,
         address = $5,
         vat_pan_number = $6,
         opening_balance = $7,
         notes = $8,
         is_active = $9,
         updated_at = NOW()
     WHERE id = $10 AND business_id = $11
     RETURNING id`,
    [
      name,
      contactPerson || null,
      phone,
      email || null,
      address || null,
      vatPanNumber || null,
      openingBalance,
      notes || null,
      isActive,
      id,
      businessId,
    ],
  );
  if (result.rowCount === 0) return null;
  return findSupplierById(id, businessId);
}

export async function deleteSupplier(id, businessId) {
  const result = await pool.query(
    `DELETE FROM suppliers
     WHERE id = $1 AND business_id = $2
     RETURNING id, name`,
    [id, businessId],
  );
  return result.rows[0];
}

export async function findSupplierPurchases(supplierName, businessId) {
  const result = await pool.query(
    `SELECT
       id,
       bill_number,
       item_count,
       total_amount::float8 AS total_amount,
       paid_amount::float8 AS paid_amount,
       payment_status,
       TO_CHAR(purchase_date, 'YYYY-MM-DD') AS purchase_date
     FROM purchases
     WHERE business_id = $1
       AND LOWER(TRIM(supplier_name)) = LOWER(TRIM($2))
     ORDER BY purchase_date DESC, id DESC
     LIMIT 10`,
    [businessId, supplierName],
  );
  return result.rows;
}

export async function updateSupplierStatus(id, businessId, isActive) {
  const result = await pool.query(
    `UPDATE suppliers
     SET is_active = $1, updated_at = NOW()
     WHERE id = $2 AND business_id = $3
     RETURNING id`,
    [Boolean(isActive), id, businessId],
  );
  if (result.rowCount === 0) return null;
  return findSupplierById(id, businessId);
}

export async function getSupplierSummary(businessId) {
  const result = await pool.query(
    `SELECT
       COUNT(*)::int AS total_count,
       COUNT(*) FILTER (WHERE is_active = TRUE)::int AS active_count,
       COUNT(*) FILTER (WHERE is_active = FALSE)::int AS inactive_count,
       COALESCE(SUM(opening_balance), 0)::float8 AS total_opening_balance,
       (
         COALESCE(SUM(opening_balance), 0) +
         COALESCE((
           SELECT SUM(p.total_amount - p.paid_amount)
           FROM purchases p
           INNER JOIN suppliers s2
             ON s2.business_id = p.business_id
            AND LOWER(TRIM(s2.name)) = LOWER(TRIM(p.supplier_name))
           WHERE p.business_id = $1
         ), 0)
       )::float8 AS total_payable
     FROM suppliers
     WHERE business_id = $1`,
    [businessId],
  );
  return result.rows[0];
}
