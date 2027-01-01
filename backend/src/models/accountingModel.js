import pool from "../config/db.js";
import { AppError } from "../utils/appError.js";

export const JOURNAL_SOURCE_TYPES = [
  "sale",
  "purchase",
  "expense",
  "khata_payment",
  "manual",
];

export const ACCOUNT_TYPES = [
  "Asset",
  "Liability",
  "Equity",
  "Revenue",
  "Expense",
];

export async function createAccountingTables() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS journal_entries (
      id SERIAL PRIMARY KEY,
      business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
      entry_number VARCHAR(40) NOT NULL,
      source_type VARCHAR(30) NOT NULL
        CHECK (source_type IN ('sale', 'purchase', 'expense', 'khata_payment', 'manual')),
      source_id INTEGER,
      entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
      description VARCHAR(240) NOT NULL,
      total_debit NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (total_debit >= 0),
      total_credit NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (total_credit >= 0),
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);

  await pool.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS journal_entries_business_number_unique
    ON journal_entries (business_id, LOWER(entry_number))
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS journal_entries_source_idx
    ON journal_entries (business_id, source_type, source_id)
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS journal_lines (
      id SERIAL PRIMARY KEY,
      journal_entry_id INTEGER NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE,
      account_code VARCHAR(20) NOT NULL,
      account_name VARCHAR(80) NOT NULL,
      account_type VARCHAR(20) NOT NULL
        CHECK (account_type IN ('Asset', 'Liability', 'Equity', 'Revenue', 'Expense')),
      debit NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (debit >= 0),
      credit NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (credit >= 0)
    )
  `);
}

function roundMoney(value) {
  return Number(Number(value || 0).toFixed(2));
}

function cashOrBankAccount(paymentMethod = "Cash") {
  const method = String(paymentMethod).trim().toLowerCase();
  if (method === "cash" || method === "petty cash") {
    return {
      accountCode: "1010",
      accountName: "Cash in Hand",
      accountType: "Asset",
    };
  }
  return {
    accountCode: "1020",
    accountName: "Bank & Digital Wallet",
    accountType: "Asset",
  };
}

export async function removeJournalBySource(businessId, sourceType, sourceId) {
  await pool.query(
    `DELETE FROM journal_entries
     WHERE business_id = $1 AND source_type = $2 AND source_id = $3`,
    [businessId, sourceType, sourceId],
  );
}

export async function postJournalEntry({
  businessId,
  sourceType = "manual",
  sourceId = null,
  entryDate,
  description,
  lines,
  createdBy,
}) {
  const cleanLines = (lines || [])
    .map((line) => ({
      accountCode: String(line.accountCode).trim(),
      accountName: String(line.accountName).trim(),
      accountType: String(line.accountType).trim(),
      debit: roundMoney(line.debit),
      credit: roundMoney(line.credit),
    }))
    .filter((line) => line.debit > 0 || line.credit > 0);

  if (cleanLines.length < 2) {
    throw new AppError("Journal entry requires at least two non-zero lines", 400);
  }

  const totalDebit = roundMoney(cleanLines.reduce((sum, l) => sum + l.debit, 0));
  const totalCredit = roundMoney(cleanLines.reduce((sum, l) => sum + l.credit, 0));
  if (totalDebit <= 0 || Math.abs(totalDebit - totalCredit) >= 0.02) {
    throw new AppError(
      "Journal entry must balance with equal debit and credit totals",
      400,
    );
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    if (sourceType !== "manual" && sourceId) {
      await client.query(
        `DELETE FROM journal_entries
         WHERE business_id = $1 AND source_type = $2 AND source_id = $3`,
        [businessId, sourceType, sourceId],
      );
    }

    const seqRes = await client.query(
      `SELECT COALESCE(MAX(id), 0)::int + 1001 AS next_seq
       FROM journal_entries
       WHERE business_id = $1`,
      [businessId],
    );
    const entryNumber = `JRN-${seqRes.rows[0]?.next_seq ?? 1001}`;

    const entryRes = await client.query(
      `INSERT INTO journal_entries (
         business_id, entry_number, source_type, source_id,
         entry_date, description, total_debit, total_credit, created_by
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id`,
      [
        businessId,
        entryNumber,
        sourceType,
        sourceId,
        entryDate || new Date().toISOString().slice(0, 10),
        description,
        totalDebit,
        totalCredit,
        createdBy ?? null,
      ],
    );
    const journalEntryId = entryRes.rows[0].id;

    for (const line of cleanLines) {
      await client.query(
        `INSERT INTO journal_lines (
           journal_entry_id, account_code, account_name, account_type, debit, credit
         )
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          journalEntryId,
          line.accountCode,
          line.accountName,
          line.accountType,
          line.debit,
          line.credit,
        ],
      );
    }

    await client.query("COMMIT");
    return findJournalEntryById(journalEntryId, businessId);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function syncInvoiceJournal(invoice, userId) {
  if (!invoice) return null;
  if (invoice.status !== "Completed") {
    await removeJournalBySource(invoice.business_id, "sale", invoice.id);
    return null;
  }

  const grandTotal = roundMoney(invoice.grand_total);
  if (grandTotal <= 0) return null;

  const collected = Math.min(roundMoney(invoice.amount_paid), grandTotal);
  const receivable = roundMoney(grandTotal - collected);
  const taxable = roundMoney(invoice.taxable_amount);
  const vatAmount = roundMoney(grandTotal - taxable);
  const entryDate = invoice.created_at
    ? new Date(invoice.created_at).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  const lines = [];
  if (collected > 0) {
    const assetAcct = cashOrBankAccount(invoice.payment_mode);
    lines.push({ ...assetAcct, debit: collected, credit: 0 });
  }
  if (receivable > 0) {
    lines.push({
      accountCode: "1100",
      accountName: "Accounts Receivable (Khata)",
      accountType: "Asset",
      debit: receivable,
      credit: 0,
    });
  }
  if (taxable > 0) {
    lines.push({
      accountCode: "4000",
      accountName: "Sales Revenue",
      accountType: "Revenue",
      debit: 0,
      credit: taxable,
    });
  }
  if (vatAmount > 0) {
    lines.push({
      accountCode: "2100",
      accountName: "VAT Output Payable",
      accountType: "Liability",
      debit: 0,
      credit: vatAmount,
    });
  }

  return postJournalEntry({
    businessId: invoice.business_id,
    sourceType: "sale",
    sourceId: invoice.id,
    entryDate,
    description: `Sale invoice ${invoice.invoice_number} (${invoice.customer_name})`,
    lines,
    createdBy: userId ?? invoice.created_by,
  });
}

export async function syncPurchaseJournal(purchase, userId) {
  if (!purchase) return null;
  const totalAmount = roundMoney(purchase.total_amount);
  if (totalAmount <= 0) return null;

  const vatCredit = Math.min(roundMoney(purchase.vat_input_credit), totalAmount);
  const netPurchase = roundMoney(totalAmount - vatCredit);
  const paidAmount = Math.min(roundMoney(purchase.paid_amount), totalAmount);
  const payable = roundMoney(totalAmount - paidAmount);

  const lines = [];
  if (netPurchase > 0) {
    lines.push({
      accountCode: "5000",
      accountName: "Inventory & Purchases",
      accountType: "Expense",
      debit: netPurchase,
      credit: 0,
    });
  }
  if (vatCredit > 0) {
    lines.push({
      accountCode: "1200",
      accountName: "VAT Input Credit",
      accountType: "Asset",
      debit: vatCredit,
      credit: 0,
    });
  }
  if (paidAmount > 0) {
    lines.push({
      accountCode: "1010",
      accountName: "Cash in Hand",
      accountType: "Asset",
      debit: 0,
      credit: paidAmount,
    });
  }
  if (payable > 0) {
    lines.push({
      accountCode: "2000",
      accountName: "Accounts Payable (Suppliers)",
      accountType: "Liability",
      debit: 0,
      credit: payable,
    });
  }

  return postJournalEntry({
    businessId: purchase.business_id,
    sourceType: "purchase",
    sourceId: purchase.id,
    entryDate: purchase.purchase_date,
    description: `Purchase bill #${purchase.bill_number} (${purchase.supplier_name})`,
    lines,
    createdBy: userId ?? purchase.created_by,
  });
}

export async function syncExpenseJournal(expense, userId) {
  if (!expense) return null;
  const amount = roundMoney(expense.amount);
  if (amount <= 0) return null;

  const creditAccount = cashOrBankAccount(expense.payment_method);
  const lines = [
    {
      accountCode: "5100",
      accountName: `Operating Expense (${expense.category})`,
      accountType: "Expense",
      debit: amount,
      credit: 0,
    },
    {
      ...creditAccount,
      debit: 0,
      credit: amount,
    },
  ];

  return postJournalEntry({
    businessId: expense.business_id,
    sourceType: "expense",
    sourceId: expense.id,
    entryDate: expense.expense_date,
    description: `Expense ${expense.expense_number}: ${expense.title}`,
    lines,
    createdBy: userId ?? expense.created_by,
  });
}

export async function syncKhataEntryJournal(entry, customer, userId) {
  if (!entry || !customer) return null;
  const amount = roundMoney(entry.amount);
  if (amount <= 0) return null;

  const lines =
    entry.entry_type === "payment"
      ? [
          {
            ...cashOrBankAccount(entry.payment_method),
            debit: amount,
            credit: 0,
          },
          {
            accountCode: "1100",
            accountName: "Accounts Receivable (Khata)",
            accountType: "Asset",
            debit: 0,
            credit: amount,
          },
        ]
      : [
          {
            accountCode: "1100",
            accountName: "Accounts Receivable (Khata)",
            accountType: "Asset",
            debit: amount,
            credit: 0,
          },
          {
            accountCode: "4000",
            accountName: "Sales Revenue",
            accountType: "Revenue",
            debit: 0,
            credit: amount,
          },
        ];

  return postJournalEntry({
    businessId: customer.business_id,
    sourceType: "khata_payment",
    sourceId: entry.id,
    entryDate: entry.entry_date,
    description:
      entry.entry_type === "payment"
        ? `Khata payment received from ${customer.name}`
        : `Khata credit charged to ${customer.name}`,
    lines,
    createdBy: userId ?? entry.created_by,
  });
}

export async function findJournalEntryById(id, businessId) {
  const entryRes = await pool.query(
    `SELECT
       je.id,
       je.business_id,
       je.entry_number,
       je.source_type,
       je.source_id,
       TO_CHAR(je.entry_date, 'YYYY-MM-DD') AS entry_date,
       je.description,
       je.total_debit::float8 AS total_debit,
       je.total_credit::float8 AS total_credit,
       je.created_by,
       je.created_at,
       u.name AS created_by_name
     FROM journal_entries je
     LEFT JOIN users u ON u.id = je.created_by
     WHERE je.id = $1 AND je.business_id = $2`,
    [id, businessId],
  );
  const entry = entryRes.rows[0];
  if (!entry) return null;

  const linesRes = await pool.query(
    `SELECT
       id,
       account_code,
       account_name,
       account_type,
       debit::float8 AS debit,
       credit::float8 AS credit
     FROM journal_lines
     WHERE journal_entry_id = $1
     ORDER BY id`,
    [id],
  );

  return { ...entry, lines: linesRes.rows };
}

export async function findJournalEntries({
  businessId,
  sourceType,
  search,
  fromDate,
  toDate,
} = {}) {
  const conditions = ["je.business_id = $1"];
  const values = [businessId];

  if (typeof sourceType === "string" && sourceType.trim()) {
    values.push(sourceType.trim().toLowerCase());
    conditions.push(`LOWER(je.source_type) = $${values.length}`);
  }

  if (typeof fromDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(fromDate.trim())) {
    values.push(fromDate.trim());
    conditions.push(`je.entry_date >= $${values.length}::date`);
  }

  if (typeof toDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(toDate.trim())) {
    values.push(toDate.trim());
    conditions.push(`je.entry_date <= $${values.length}::date`);
  }

  if (typeof search === "string" && search.trim()) {
    values.push(`%${search.trim().toLowerCase()}%`);
    conditions.push(
      `(LOWER(je.entry_number) LIKE $${values.length}
        OR LOWER(je.description) LIKE $${values.length}
        OR LOWER(je.source_type) LIKE $${values.length})`,
    );
  }

  const entriesRes = await pool.query(
    `SELECT
       je.id,
       je.business_id,
       je.entry_number,
       je.source_type,
       je.source_id,
       TO_CHAR(je.entry_date, 'YYYY-MM-DD') AS entry_date,
       je.description,
       je.total_debit::float8 AS total_debit,
       je.total_credit::float8 AS total_credit,
       je.created_by,
       je.created_at,
       u.name AS created_by_name
     FROM journal_entries je
     LEFT JOIN users u ON u.id = je.created_by
     WHERE ${conditions.join(" AND ")}
     ORDER BY je.entry_date DESC, je.id DESC
     LIMIT 100`,
    values,
  );

  const entries = entriesRes.rows;
  if (entries.length === 0) return [];

  const entryIds = entries.map((e) => e.id);
  const linesRes = await pool.query(
    `SELECT
       id,
       journal_entry_id,
       account_code,
       account_name,
       account_type,
       debit::float8 AS debit,
       credit::float8 AS credit
     FROM journal_lines
     WHERE journal_entry_id = ANY($1::int[])
     ORDER BY id`,
    [entryIds],
  );

  const linesByEntry = new Map();
  for (const line of linesRes.rows) {
    if (!linesByEntry.has(line.journal_entry_id)) {
      linesByEntry.set(line.journal_entry_id, []);
    }
    linesByEntry.get(line.journal_entry_id).push(line);
  }

  return entries.map((entry) => ({
    ...entry,
    lines: linesByEntry.get(entry.id) || [],
  }));
}

export async function getTrialBalance(businessId) {
  const result = await pool.query(
    `SELECT
       jl.account_code,
       jl.account_name,
       jl.account_type,
       COALESCE(SUM(jl.debit), 0)::float8 AS total_debit,
       COALESCE(SUM(jl.credit), 0)::float8 AS total_credit,
       COALESCE(SUM(jl.debit - jl.credit), 0)::float8 AS net_balance
     FROM journal_lines jl
     INNER JOIN journal_entries je ON je.id = jl.journal_entry_id
     WHERE je.business_id = $1
     GROUP BY jl.account_code, jl.account_name, jl.account_type
     ORDER BY jl.account_code ASC, jl.account_name ASC`,
    [businessId],
  );
  return result.rows;
}

export async function getAccountingSummary(businessId) {
  const [totalsRes, trialBalance] = await Promise.all([
    pool.query(
      `SELECT
         COUNT(*)::int AS total_entries,
         COALESCE(SUM(total_debit), 0)::float8 AS total_debits,
         COALESCE(SUM(total_credit), 0)::float8 AS total_credits,
         COUNT(*) FILTER (WHERE source_type = 'sale')::int AS sales_entries,
         COUNT(*) FILTER (WHERE source_type = 'purchase')::int AS purchase_entries,
         COUNT(*) FILTER (WHERE source_type = 'expense')::int AS expense_entries
       FROM journal_entries
       WHERE business_id = $1`,
      [businessId],
    ),
    getTrialBalance(businessId),
  ]);

  const totalRevenue = trialBalance
    .filter((row) => row.account_type === "Revenue")
    .reduce((sum, row) => sum + (row.total_credit - row.total_debit), 0);

  const totalCostsAndExpenses = trialBalance
    .filter((row) => row.account_type === "Expense")
    .reduce((sum, row) => sum + (row.total_debit - row.total_credit), 0);

  return {
    ...totalsRes.rows[0],
    ledger_revenue: roundMoney(totalRevenue),
    ledger_expenses: roundMoney(totalCostsAndExpenses),
    net_operating_result: roundMoney(totalRevenue - totalCostsAndExpenses),
    trial_balance: trialBalance,
  };
}

export async function deleteManualJournal(id, businessId) {
  const result = await pool.query(
    `DELETE FROM journal_entries
     WHERE id = $1 AND business_id = $2 AND source_type = 'manual'
     RETURNING id, entry_number`,
    [id, businessId],
  );
  return result.rows[0];
}
