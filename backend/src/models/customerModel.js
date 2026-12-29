import pool from "../config/db.js";

export async function createCustomerTables() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS customers (
      id SERIAL PRIMARY KEY,
      business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
      name VARCHAR(120) NOT NULL,
      phone VARCHAR(30) NOT NULL,
      email VARCHAR(255),
      address VARCHAR(200),
      credit_limit NUMERIC(12, 2) NOT NULL DEFAULT 50000 CHECK (credit_limit >= 0),
      opening_balance NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (opening_balance >= 0),
      notes TEXT,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);

  await pool.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS customers_business_name_unique
    ON customers (business_id, LOWER(name))
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS customer_khata_entries (
      id SERIAL PRIMARY KEY,
      business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
      customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      entry_type VARCHAR(20) NOT NULL CHECK (entry_type IN ('credit', 'payment')),
      amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
      payment_method VARCHAR(30) NOT NULL DEFAULT 'Cash'
        CHECK (payment_method IN ('Cash', 'Fonepay', 'Bank Transfer', 'Card', 'Adjustment')),
      reference_no VARCHAR(80),
      notes TEXT,
      entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);
}

const CUSTOMER_SELECT = `
  c.id,
  c.business_id,
  c.name,
  c.phone,
  c.email,
  c.address,
  c.credit_limit::float8 AS credit_limit,
  c.opening_balance::float8 AS opening_balance,
  c.notes,
  c.is_active,
  c.created_by,
  c.created_at,
  c.updated_at,
  u.name AS created_by_name,
  COALESCE(ke.total_credits, 0)::float8 AS total_credit_entries,
  COALESCE(ke.total_payments, 0)::float8 AS total_payments,
  COALESCE(ke.entry_count, 0)::int AS khata_entry_count,
  COALESCE(inv.invoice_due, 0)::float8 AS invoice_due,
  COALESCE(inv.invoice_count, 0)::int AS invoice_count,
  (
    c.opening_balance +
    COALESCE(ke.total_credits, 0) +
    COALESCE(inv.invoice_due, 0) -
    COALESCE(ke.total_payments, 0)
  )::float8 AS current_balance
`;

const CUSTOMER_JOINS = `
  FROM customers c
  LEFT JOIN users u ON u.id = c.created_by
  LEFT JOIN (
    SELECT
      customer_id,
      COUNT(*)::int AS entry_count,
      COALESCE(SUM(amount) FILTER (WHERE entry_type = 'credit'), 0) AS total_credits,
      COALESCE(SUM(amount) FILTER (WHERE entry_type = 'payment'), 0) AS total_payments
    FROM customer_khata_entries
    GROUP BY customer_id
  ) ke ON ke.customer_id = c.id
  LEFT JOIN (
    SELECT
      business_id,
      LOWER(TRIM(customer_name)) AS norm_name,
      COUNT(*)::int AS invoice_count,
      COALESCE(SUM(GREATEST(grand_total - amount_paid, 0)), 0) AS invoice_due
    FROM invoices
    WHERE status != 'Cancelled'
    GROUP BY business_id, LOWER(TRIM(customer_name))
  ) inv
    ON inv.business_id = c.business_id
   AND inv.norm_name = LOWER(TRIM(c.name))
`;

export async function findAllCustomers({
  businessId,
  search,
  status,
  dueOnly,
} = {}) {
  const conditions = ["c.business_id = $1"];
  const values = [businessId];

  if (status === "active") {
    conditions.push("c.is_active = TRUE");
  } else if (status === "inactive") {
    conditions.push("c.is_active = FALSE");
  }

  if (typeof search === "string" && search.trim()) {
    values.push(`%${search.trim().toLowerCase()}%`);
    conditions.push(
      `(LOWER(c.name) LIKE $${values.length}
        OR LOWER(c.phone) LIKE $${values.length}
        OR LOWER(COALESCE(c.email, '')) LIKE $${values.length}
        OR LOWER(COALESCE(c.address, '')) LIKE $${values.length})`,
    );
  }

  const dueFilter =
    dueOnly === "true" || dueOnly === true
      ? `AND (
           c.opening_balance +
           COALESCE(ke.total_credits, 0) +
           COALESCE(inv.invoice_due, 0) -
           COALESCE(ke.total_payments, 0)
         ) > 0`
      : "";

  const result = await pool.query(
    `SELECT ${CUSTOMER_SELECT}
     ${CUSTOMER_JOINS}
     WHERE ${conditions.join(" AND ")}
     ${dueFilter}
     ORDER BY c.is_active DESC, current_balance DESC, LOWER(c.name) ASC`,
    values,
  );
  return result.rows;
}

export async function findCustomerById(id, businessId) {
  const result = await pool.query(
    `SELECT ${CUSTOMER_SELECT}
     ${CUSTOMER_JOINS}
     WHERE c.id = $1 AND c.business_id = $2`,
    [id, businessId],
  );
  return result.rows[0];
}

export async function findDefaultKhataLimit(businessId) {
  const result = await pool.query(
    `SELECT COALESCE(default_khata_limit, 50000)::float8 AS default_khata_limit
     FROM businesses
     WHERE id = $1`,
    [businessId],
  );
  return result.rows[0]?.default_khata_limit ?? 50000;
}

export async function createCustomer({
  businessId,
  name,
  phone,
  email,
  address,
  creditLimit,
  openingBalance,
  notes,
  isActive,
  createdBy,
}) {
  const result = await pool.query(
    `INSERT INTO customers (
       business_id, name, phone, email, address,
       credit_limit, opening_balance, notes, is_active, created_by
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING id`,
    [
      businessId,
      name,
      phone,
      email || null,
      address || null,
      creditLimit,
      openingBalance,
      notes || null,
      isActive,
      createdBy ?? null,
    ],
  );
  return findCustomerById(result.rows[0].id, businessId);
}

export async function updateCustomer(
  id,
  businessId,
  {
    name,
    phone,
    email,
    address,
    creditLimit,
    openingBalance,
    notes,
    isActive,
  },
) {
  const result = await pool.query(
    `UPDATE customers
     SET name = $1,
         phone = $2,
         email = $3,
         address = $4,
         credit_limit = $5,
         opening_balance = $6,
         notes = $7,
         is_active = $8,
         updated_at = NOW()
     WHERE id = $9 AND business_id = $10
     RETURNING id`,
    [
      name,
      phone,
      email || null,
      address || null,
      creditLimit,
      openingBalance,
      notes || null,
      isActive,
      id,
      businessId,
    ],
  );
  if (result.rowCount === 0) return null;
  return findCustomerById(id, businessId);
}

export async function updateCustomerStatus(id, businessId, isActive) {
  const result = await pool.query(
    `UPDATE customers
     SET is_active = $1, updated_at = NOW()
     WHERE id = $2 AND business_id = $3
     RETURNING id`,
    [Boolean(isActive), id, businessId],
  );
  if (result.rowCount === 0) return null;
  return findCustomerById(id, businessId);
}

export async function deleteCustomer(id, businessId) {
  const result = await pool.query(
    `DELETE FROM customers
     WHERE id = $1 AND business_id = $2
     RETURNING id, name`,
    [id, businessId],
  );
  return result.rows[0];
}

export async function findCustomerLedger(customerId, customerName, businessId) {
  const [entriesResult, invoicesResult] = await Promise.all([
    pool.query(
      `SELECT
         k.id,
         k.customer_id,
         k.entry_type,
         k.amount::float8 AS amount,
         k.payment_method,
         k.reference_no,
         k.notes,
         TO_CHAR(k.entry_date, 'YYYY-MM-DD') AS entry_date,
         k.created_by,
         k.created_at,
         u.name AS created_by_name
       FROM customer_khata_entries k
       LEFT JOIN users u ON u.id = k.created_by
       WHERE k.customer_id = $1 AND k.business_id = $2
       ORDER BY k.entry_date DESC, k.id DESC`,
      [customerId, businessId],
    ),
    pool.query(
      `SELECT
         id,
         invoice_number,
         payment_mode,
         payment_status,
         status,
         grand_total::float8 AS grand_total,
         amount_paid::float8 AS amount_paid,
         GREATEST(grand_total - amount_paid, 0)::float8 AS due_amount,
         created_at
       FROM invoices
       WHERE business_id = $1
         AND LOWER(TRIM(customer_name)) = LOWER(TRIM($2))
         AND status != 'Cancelled'
       ORDER BY created_at DESC, id DESC
       LIMIT 15`,
      [businessId, customerName],
    ),
  ]);

  return {
    entries: entriesResult.rows,
    invoices: invoicesResult.rows,
  };
}

export async function addKhataEntry({
  businessId,
  customerId,
  entryType,
  amount,
  paymentMethod,
  referenceNo,
  notes,
  entryDate,
  createdBy,
}) {
  const result = await pool.query(
    `INSERT INTO customer_khata_entries (
       business_id, customer_id, entry_type, amount,
       payment_method, reference_no, notes, entry_date, created_by
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING
       id,
       customer_id,
       entry_type,
       amount::float8 AS amount,
       payment_method,
       reference_no,
       notes,
       TO_CHAR(entry_date, 'YYYY-MM-DD') AS entry_date,
       created_by,
       created_at`,
    [
      businessId,
      customerId,
      entryType,
      amount,
      paymentMethod,
      referenceNo || null,
      notes || null,
      entryDate,
      createdBy ?? null,
    ],
  );
  return result.rows[0];
}

export async function deleteKhataEntry(entryId, customerId, businessId) {
  const result = await pool.query(
    `DELETE FROM customer_khata_entries
     WHERE id = $1 AND customer_id = $2 AND business_id = $3
     RETURNING id, entry_type, amount::float8 AS amount`,
    [entryId, customerId, businessId],
  );
  return result.rows[0];
}

export async function getCustomerSummary(businessId) {
  const result = await pool.query(
    `SELECT
       COUNT(*)::int AS total_count,
       COUNT(*) FILTER (WHERE current_balance > 0)::int AS due_count,
       COUNT(*) FILTER (WHERE current_balance > credit_limit)::int AS over_limit_count,
       COALESCE(SUM(GREATEST(current_balance, 0)), 0)::float8 AS total_receivable,
       COALESCE(SUM(total_payments), 0)::float8 AS total_collected
     FROM (
       SELECT ${CUSTOMER_SELECT}
       ${CUSTOMER_JOINS}
       WHERE c.business_id = $1
     ) ledger`,
    [businessId],
  );
  return result.rows[0];
}
