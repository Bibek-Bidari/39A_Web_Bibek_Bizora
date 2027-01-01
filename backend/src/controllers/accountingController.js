import pool from "../config/db.js";
import { AppError } from "../utils/appError.js";
import { validateJournalEntry } from "../utils/validator.js";
import * as Accounting from "../models/accountingModel.js";
import * as Invoice from "../models/invoiceModel.js";
import * as Purchase from "../models/purchaseModel.js";
import * as Expense from "../models/expenseModel.js";

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new AppError("Invalid journal entry id", 400);
  }
  return id;
}

export async function getLedger(req, res) {
  const { sourceType, search, fromDate, toDate } = req.query;
  const businessId = req.user.business_id;

  const [entries, summary] = await Promise.all([
    Accounting.findJournalEntries({
      businessId,
      sourceType,
      search,
      fromDate,
      toDate,
    }),
    Accounting.getAccountingSummary(businessId),
  ]);

  res.json({ entries, summary });
}

export async function getTrialBalance(req, res) {
  const summary = await Accounting.getAccountingSummary(req.user.business_id);
  res.json({
    trialBalance: summary.trial_balance,
    summary,
  });
}

export async function createManualJournal(req, res) {
  const error = validateJournalEntry(req.body);
  if (error) {
    throw new AppError(error, 400);
  }

  const entry = await Accounting.postJournalEntry({
    businessId: req.user.business_id,
    sourceType: "manual",
    sourceId: null,
    entryDate: req.body.entryDate?.trim(),
    description: req.body.description.trim(),
    lines: req.body.lines,
    createdBy: req.user.id,
  });

  res.status(201).json({
    message: "Manual journal entry posted",
    entry,
  });
}

export async function deleteManualJournal(req, res) {
  const deleted = await Accounting.deleteManualJournal(
    parseId(req.params.id),
    req.user.business_id,
  );
  if (!deleted) {
    throw new AppError("Manual journal entry not found", 404);
  }

  res.json({
    message: "Manual journal entry deleted",
    deleted,
  });
}

export async function syncLedger(req, res) {
  const businessId = req.user.business_id;
  const userId = req.user.id;

  const [invoices, purchases, expenses, khataRes] = await Promise.all([
    Invoice.findAllInvoices({ businessId }),
    Purchase.findAllPurchases({ businessId }),
    Expense.findAllExpenses({ businessId }),
    pool.query(
      `SELECT
         k.id,
         k.entry_type,
         k.amount::float8 AS amount,
         k.payment_method,
         TO_CHAR(k.entry_date, 'YYYY-MM-DD') AS entry_date,
         k.created_by,
         c.business_id,
         c.name AS customer_name
       FROM customer_khata_entries k
       INNER JOIN customers c ON c.id = k.customer_id
       WHERE k.business_id = $1`,
      [businessId],
    ),
  ]);

  let synced = 0;
  for (const invoice of invoices) {
    if (invoice.status === "Completed") {
      await Accounting.syncInvoiceJournal(invoice, userId);
      synced += 1;
    }
  }
  for (const purchase of purchases) {
    await Accounting.syncPurchaseJournal(purchase, userId);
    synced += 1;
  }
  for (const expense of expenses) {
    await Accounting.syncExpenseJournal(expense, userId);
    synced += 1;
  }
  for (const row of khataRes.rows) {
    await Accounting.syncKhataEntryJournal(
      row,
      { business_id: row.business_id, name: row.customer_name },
      userId,
    );
    synced += 1;
  }

  const summary = await Accounting.getAccountingSummary(businessId);
  res.json({
    message: `Synchronized ${synced} transaction records into accounting ledger`,
    syncedCount: synced,
    summary,
  });
}
