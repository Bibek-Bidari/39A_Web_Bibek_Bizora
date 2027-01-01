import pool from "../config/db.js";

export const EXPENSE_CATEGORIES = [
  "Rent",
  "Utilities",
  "Salaries",
  "Transport & Delivery",
  "Marketing",
  "Office Supplies",
  "Maintenance",
  "Taxes & Fees",
  "Other",
];

export const EXPENSE_PAYMENT_METHODS = [
  "Cash",
  "Fonepay",
  "Bank Transfer",
  "Card",
  "Petty Cash",
];

export async function createExpensesTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS expenses (
      id SERIAL PRIMARY KEY,
      business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
      branch_id INTEGER REFERENCES branches(id) ON DELETE SET NULL,
      expense_number VARCHAR(40) NOT NULL,
      title VARCHAR(140) NOT NULL,
      category VARCHAR(60) NOT NULL DEFAULT 'Other',
      amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
      payment_method VARCHAR(30) NOT NULL DEFAULT 'Cash'
        CHECK (payment_method IN ('Cash', 'Fonepay', 'Bank Transfer', 'Card', 'Petty Cash')),
      vendor_name VARCHAR(120),
      reference_no VARCHAR(80),
      expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
      notes TEXT,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);

  await pool.query(`
    ALTER TABLE expenses
      ADD COLUMN IF NOT EXISTS expense_number VARCHAR(40)
  `);

  await pool.query(`
    UPDATE expenses
    SET expense_number = 'EXP-' || (1000 + id)
    WHERE expense_number IS NULL OR expense_number = ''
  `);

  await pool.query(`
    ALTER TABLE expenses
      ALTER COLUMN expense_number SET NOT NULL
  `);

  await pool.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS expenses_business_number_unique
    ON expenses (business_id, LOWER(expense_number))
  `);
}

const EXPENSE_SELECT = `
  e.id,
  e.business_id,
  e.branch_id,
  e.expense_number,
  e.title,
  e.category,
  e.amount::float8 AS amount,
  e.payment_method,
  e.vendor_name,
  e.reference_no,
  TO_CHAR(e.expense_date, 'YYYY-MM-DD') AS expense_date,
  e.notes,
  e.created_by,
  e.created_at,
  e.updated_at,
  u.name AS created_by_name,
  br.name AS branch_name
`;

export async function findAllExpenses({
  businessId,
  search,
  category,
  paymentMethod,
  fromDate,
  toDate,
} = {}) {
  const conditions = ["e.business_id = $1"];
  const values = [businessId];

  if (typeof category === "string" && category.trim()) {
    values.push(category.trim().toLowerCase());
    conditions.push(`LOWER(e.category) = $${values.length}`);
  }

  if (typeof paymentMethod === "string" && paymentMethod.trim()) {
    values.push(paymentMethod.trim().toLowerCase());
    conditions.push(`LOWER(e.payment_method) = $${values.length}`);
  }

  if (typeof fromDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(fromDate.trim())) {
    values.push(fromDate.trim());
    conditions.push(`e.expense_date >= $${values.length}::date`);
  }

  if (typeof toDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(toDate.trim())) {
    values.push(toDate.trim());
    conditions.push(`e.expense_date <= $${values.length}::date`);
  }

  if (typeof search === "string" && search.trim()) {
    values.push(`%${search.trim().toLowerCase()}%`);
    conditions.push(
      `(LOWER(e.expense_number) LIKE $${values.length}
        OR LOWER(e.title) LIKE $${values.length}
        OR LOWER(e.category) LIKE $${values.length}
        OR LOWER(COALESCE(e.vendor_name, '')) LIKE $${values.length}
        OR LOWER(COALESCE(e.reference_no, '')) LIKE $${values.length})`,
    );
  }

  const result = await pool.query(
    `SELECT ${EXPENSE_SELECT}
     FROM expenses e
     LEFT JOIN users u ON u.id = e.created_by
     LEFT JOIN branches br ON br.id = e.branch_id
     WHERE ${conditions.join(" AND ")}
     ORDER BY e.expense_date DESC, e.id DESC`,
    values,
  );
  return result.rows;
}

export async function findExpenseById(id, businessId) {
  const result = await pool.query(
    `SELECT ${EXPENSE_SELECT}
     FROM expenses e
     LEFT JOIN users u ON u.id = e.created_by
     LEFT JOIN branches br ON br.id = e.branch_id
     WHERE e.id = $1 AND e.business_id = $2`,
    [id, businessId],
  );
  return result.rows[0];
}

export async function createExpense({
  businessId,
  branchId,
  expenseNumber,
  title,
  category,
  amount,
  paymentMethod,
  vendorName,
  referenceNo,
  expenseDate,
  notes,
  createdBy,
}) {
  let finalNumber = expenseNumber?.trim().toUpperCase();
  if (!finalNumber) {
    const seqRes = await pool.query(
      `SELECT COALESCE(MAX(id), 0)::int + 1001 AS next_seq
       FROM expenses
       WHERE business_id = $1`,
      [businessId],
    );
    finalNumber = `EXP-${seqRes.rows[0]?.next_seq ?? 1001}`;
  }

  const result = await pool.query(
    `INSERT INTO expenses (
       business_id, branch_id, expense_number, title, category,
       amount, payment_method, vendor_name, reference_no,
       expense_date, notes, created_by
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
     RETURNING id`,
    [
      businessId,
      branchId ?? null,
      finalNumber,
      title,
      category,
      amount,
      paymentMethod,
      vendorName || null,
      referenceNo || null,
      expenseDate,
      notes || null,
      createdBy ?? null,
    ],
  );
  return findExpenseById(result.rows[0].id, businessId);
}

export async function updateExpense(
  id,
  businessId,
  {
    title,
    category,
    amount,
    paymentMethod,
    vendorName,
    referenceNo,
    expenseDate,
    notes,
  },
) {
  const result = await pool.query(
    `UPDATE expenses
     SET title = $1,
         category = $2,
         amount = $3,
         payment_method = $4,
         vendor_name = $5,
         reference_no = $6,
         expense_date = $7,
         notes = $8,
         updated_at = NOW()
     WHERE id = $9 AND business_id = $10
     RETURNING id`,
    [
      title,
      category,
      amount,
      paymentMethod,
      vendorName || null,
      referenceNo || null,
      expenseDate,
      notes || null,
      id,
      businessId,
    ],
  );
  if (result.rowCount === 0) return null;
  return findExpenseById(id, businessId);
}

export async function deleteExpense(id, businessId) {
  const result = await pool.query(
    `DELETE FROM expenses
     WHERE id = $1 AND business_id = $2
     RETURNING id, expense_number, title`,
    [id, businessId],
  );
  return result.rows[0];
}

export async function getExpenseSummary(businessId) {
  const [totalsRes, categoryRes] = await Promise.all([
    pool.query(
      `SELECT
         COUNT(*)::int AS total_count,
         COALESCE(SUM(amount), 0)::float8 AS total_expenses,
         COALESCE(
           SUM(amount) FILTER (
             WHERE DATE_TRUNC('month', expense_date) = DATE_TRUNC('month', CURRENT_DATE)
           ),
           0
         )::float8 AS this_month_expenses,
         COALESCE(
           SUM(amount) FILTER (WHERE payment_method IN ('Cash', 'Petty Cash')),
           0
         )::float8 AS cash_expenses
       FROM expenses
       WHERE business_id = $1`,
      [businessId],
    ),
    pool.query(
      `SELECT
         category,
         COUNT(*)::int AS count,
         COALESCE(SUM(amount), 0)::float8 AS total
       FROM expenses
       WHERE business_id = $1
       GROUP BY category
       ORDER BY total DESC`,
      [businessId],
    ),
  ]);

  return {
    ...totalsRes.rows[0],
    by_category: categoryRes.rows,
  };
}
