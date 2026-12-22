import pool from "../config/db.js";

export async function createPurchasesTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS purchases (
      id SERIAL PRIMARY KEY,
      business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
      branch_id INTEGER REFERENCES branches(id) ON DELETE SET NULL,
      bill_number VARCHAR(60) NOT NULL,
      supplier_name VARCHAR(120) NOT NULL,
      item_count INTEGER NOT NULL DEFAULT 1 CHECK (item_count >= 1),
      total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount > 0),
      paid_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
      vat_input_credit NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (vat_input_credit >= 0),
      payment_status VARCHAR(20) NOT NULL DEFAULT 'Unpaid'
        CHECK (payment_status IN ('Paid', 'Partial', 'Unpaid')),
      purchase_date DATE NOT NULL DEFAULT CURRENT_DATE,
      bill_path TEXT,
      bill_name VARCHAR(200),
      notes TEXT,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);

  await pool.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS purchases_business_bill_unique
    ON purchases (business_id, LOWER(bill_number))
  `);
}

const PURCHASE_SELECT = `
  p.id,
  p.business_id,
  p.branch_id,
  p.bill_number,
  p.supplier_name,
  p.item_count,
  p.total_amount::float8 AS total_amount,
  p.paid_amount::float8 AS paid_amount,
  p.vat_input_credit::float8 AS vat_input_credit,
  p.payment_status,
  TO_CHAR(p.purchase_date, 'YYYY-MM-DD') AS purchase_date,
  (p.bill_path IS NOT NULL) AS has_bill,
  p.bill_path,
  p.bill_name,
  p.notes,
  p.created_by,
  p.created_at,
  p.updated_at,
  u.name AS created_by_name,
  u.role AS created_by_role,
  br.name AS branch_name
`;

export async function findAllPurchases({
  businessId,
  search,
  paymentStatus,
} = {}) {
  const conditions = ["p.business_id = $1"];
  const values = [businessId];

  if (typeof paymentStatus === "string" && paymentStatus.trim()) {
    values.push(paymentStatus.trim().toLowerCase());
    conditions.push(`LOWER(p.payment_status) = $${values.length}`);
  }

  if (typeof search === "string" && search.trim()) {
    values.push(`%${search.trim().toLowerCase()}%`);
    conditions.push(
      `(LOWER(p.bill_number) LIKE $${values.length} OR LOWER(p.supplier_name) LIKE $${values.length})`,
    );
  }

  const result = await pool.query(
    `SELECT ${PURCHASE_SELECT}
     FROM purchases p
     LEFT JOIN users u ON u.id = p.created_by
     LEFT JOIN branches br ON br.id = p.branch_id
     WHERE ${conditions.join(" AND ")}
     ORDER BY p.purchase_date DESC, p.id DESC`,
    values,
  );
  return result.rows;
}

export async function findPurchaseById(id, businessId) {
  const result = await pool.query(
    `SELECT ${PURCHASE_SELECT}
     FROM purchases p
     LEFT JOIN users u ON u.id = p.created_by
     LEFT JOIN branches br ON br.id = p.branch_id
     WHERE p.id = $1 AND p.business_id = $2`,
    [id, businessId],
  );
  return result.rows[0];
}

export async function createPurchase({
  businessId,
  branchId,
  billNumber,
  supplierName,
  itemCount,
  totalAmount,
  paidAmount,
  vatInputCredit,
  paymentStatus,
  purchaseDate,
  billPath,
  billName,
  notes,
  createdBy,
}) {
  const result = await pool.query(
    `INSERT INTO purchases (
       business_id, branch_id, bill_number, supplier_name, item_count,
       total_amount, paid_amount, vat_input_credit, payment_status,
       purchase_date, bill_path, bill_name, notes, created_by
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
     RETURNING id`,
    [
      businessId,
      branchId ?? null,
      billNumber,
      supplierName,
      itemCount,
      totalAmount,
      paidAmount,
      vatInputCredit,
      paymentStatus,
      purchaseDate,
      billPath ?? null,
      billName ?? null,
      notes || null,
      createdBy ?? null,
    ],
  );
  return findPurchaseById(result.rows[0].id, businessId);
}

export async function updatePurchase(
  id,
  businessId,
  {
    billNumber,
    supplierName,
    itemCount,
    totalAmount,
    paidAmount,
    vatInputCredit,
    paymentStatus,
    purchaseDate,
    billPath,
    billName,
    notes,
  },
) {
  const result = await pool.query(
    `UPDATE purchases
     SET bill_number = $1,
         supplier_name = $2,
         item_count = $3,
         total_amount = $4,
         paid_amount = $5,
         vat_input_credit = $6,
         payment_status = $7,
         purchase_date = $8,
         bill_path = COALESCE($9, bill_path),
         bill_name = COALESCE($10, bill_name),
         notes = $11,
         updated_at = NOW()
     WHERE id = $12 AND business_id = $13
     RETURNING id`,
    [
      billNumber,
      supplierName,
      itemCount,
      totalAmount,
      paidAmount,
      vatInputCredit,
      paymentStatus,
      purchaseDate,
      billPath ?? null,
      billName ?? null,
      notes || null,
      id,
      businessId,
    ],
  );
  if (result.rowCount === 0) return null;
  return findPurchaseById(id, businessId);
}

export async function setPurchaseBill(id, businessId, billPath, billName) {
  const result = await pool.query(
    `UPDATE purchases
     SET bill_path = $1, bill_name = $2, updated_at = NOW()
     WHERE id = $3 AND business_id = $4
     RETURNING id`,
    [billPath, billName, id, businessId],
  );
  if (result.rowCount === 0) return null;
  return findPurchaseById(id, businessId);
}

export async function deletePurchase(id, businessId) {
  const result = await pool.query(
    `DELETE FROM purchases
     WHERE id = $1 AND business_id = $2
     RETURNING id, bill_number, bill_path`,
    [id, businessId],
  );
  return result.rows[0];
}

export async function getPurchaseSummary(businessId) {
  const result = await pool.query(
    `SELECT
       COUNT(*)::int AS total_count,
       COALESCE(SUM(total_amount), 0)::float8 AS total_purchases,
       COALESCE(SUM(paid_amount), 0)::float8 AS paid_bills,
       COALESCE(SUM(total_amount - paid_amount), 0)::float8 AS pending_payables,
       COALESCE(SUM(vat_input_credit), 0)::float8 AS vat_input_credit
     FROM purchases
     WHERE business_id = $1`,
    [businessId],
  );
  return result.rows[0];
}
