import { AppError } from "../utils/appError.js";
import { validateExpense } from "../utils/validator.js";
import * as Expense from "../models/expenseModel.js";
import {
  removeJournalBySource,
  syncExpenseJournal,
} from "../models/accountingModel.js";

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new AppError("Invalid expense id", 400);
  }
  return id;
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export async function getExpenses(req, res) {
  const { search, category, paymentMethod, fromDate, toDate } = req.query;
  const businessId = req.user.business_id;

  const [expenses, summary] = await Promise.all([
    Expense.findAllExpenses({
      businessId,
      search,
      category,
      paymentMethod,
      fromDate,
      toDate,
    }),
    Expense.getExpenseSummary(businessId),
  ]);

  res.json({
    expenses,
    summary,
    categories: Expense.EXPENSE_CATEGORIES,
    paymentMethods: Expense.EXPENSE_PAYMENT_METHODS,
  });
}

export async function getExpenseById(req, res) {
  const expense = await Expense.findExpenseById(
    parseId(req.params.id),
    req.user.business_id,
  );
  if (!expense) {
    throw new AppError("Expense record not found", 404);
  }
  res.json({ expense });
}

export async function createExpense(req, res) {
  const error = validateExpense(req.body);
  if (error) {
    throw new AppError(error, 400);
  }

  try {
    const expense = await Expense.createExpense({
      businessId: req.user.business_id,
      branchId: req.user.branch_id,
      expenseNumber: req.body.expenseNumber,
      title: req.body.title.trim(),
      category: req.body.category?.trim() || "Other",
      amount: Number(req.body.amount),
      paymentMethod: req.body.paymentMethod?.trim() || "Cash",
      vendorName: req.body.vendorName?.trim(),
      referenceNo: req.body.referenceNo?.trim(),
      expenseDate: req.body.expenseDate?.trim() || todayIso(),
      notes: req.body.notes?.trim(),
      createdBy: req.user.id,
    });

    await syncExpenseJournal(expense, req.user.id);

    res.status(201).json({
      message: "Expense recorded and posted to ledger",
      expense,
    });
  } catch (err) {
    if (err?.code === "23505") {
      throw new AppError("An expense with this number already exists", 409);
    }
    throw err;
  }
}

export async function updateExpense(req, res) {
  const id = parseId(req.params.id);
  const error = validateExpense(req.body);
  if (error) {
    throw new AppError(error, 400);
  }

  const existing = await Expense.findExpenseById(id, req.user.business_id);
  if (!existing) {
    throw new AppError("Expense record not found", 404);
  }

  const expense = await Expense.updateExpense(id, req.user.business_id, {
    title: req.body.title.trim(),
    category: req.body.category?.trim() || existing.category,
    amount: Number(req.body.amount),
    paymentMethod: req.body.paymentMethod?.trim() || existing.payment_method,
    vendorName: req.body.vendorName?.trim(),
    referenceNo: req.body.referenceNo?.trim(),
    expenseDate: req.body.expenseDate?.trim() || existing.expense_date,
    notes: req.body.notes?.trim(),
  });

  await syncExpenseJournal(expense, req.user.id);

  res.json({
    message: "Expense updated and ledger synced",
    expense,
  });
}

export async function deleteExpense(req, res) {
  const id = parseId(req.params.id);
  const deleted = await Expense.deleteExpense(id, req.user.business_id);
  if (!deleted) {
    throw new AppError("Expense record not found", 404);
  }

  await removeJournalBySource(req.user.business_id, "expense", id);

  res.json({
    message: "Expense and linked journal entry deleted",
    deleted,
  });
}
