import { AppError } from "../utils/appError.js";
import {
  parseBooleanField,
  validateCustomer,
  validateKhataEntry,
} from "../utils/validator.js";
import * as Customer from "../models/customerModel.js";
import {
  removeJournalBySource,
  syncKhataEntryJournal,
} from "../models/accountingModel.js";

function parseId(value, label = "customer id") {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new AppError(`Invalid ${label}`, 400);
  }
  return id;
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export async function getCustomers(req, res) {
  const { search, status, dueOnly } = req.query;
  const businessId = req.user.business_id;

  const [customers, summary, defaultKhataLimit] = await Promise.all([
    Customer.findAllCustomers({ businessId, search, status, dueOnly }),
    Customer.getCustomerSummary(businessId),
    Customer.findDefaultKhataLimit(businessId),
  ]);

  res.json({ customers, summary, defaultKhataLimit });
}

export async function getCustomerById(req, res) {
  const id = parseId(req.params.id);
  const businessId = req.user.business_id;
  const customer = await Customer.findCustomerById(id, businessId);
  if (!customer) {
    throw new AppError("Customer not found", 404);
  }

  const ledger = await Customer.findCustomerLedger(
    id,
    customer.name,
    businessId,
  );
  res.json({ customer, ...ledger });
}

export async function createCustomer(req, res) {
  const error = validateCustomer(req.body);
  if (error) {
    throw new AppError(error, 400);
  }

  const businessId = req.user.business_id;
  const defaultLimit = await Customer.findDefaultKhataLimit(businessId);
  const creditLimit =
    req.body.creditLimit !== undefined && req.body.creditLimit !== ""
      ? Number(req.body.creditLimit)
      : defaultLimit;
  const openingBalance =
    req.body.openingBalance !== undefined && req.body.openingBalance !== ""
      ? Number(req.body.openingBalance)
      : 0;

  try {
    const customer = await Customer.createCustomer({
      businessId,
      name: req.body.name.trim(),
      phone: req.body.phone.trim(),
      email: req.body.email?.trim().toLowerCase(),
      address: req.body.address?.trim(),
      creditLimit,
      openingBalance,
      notes: req.body.notes?.trim(),
      isActive: parseBooleanField(req.body.isActive, true),
      createdBy: req.user.id,
    });

    res.status(201).json({
      message: "Customer profile created successfully",
      customer,
    });
  } catch (err) {
    if (err?.code === "23505") {
      throw new AppError("A customer with this name already exists", 409);
    }
    throw err;
  }
}

export async function updateCustomer(req, res) {
  const error = validateCustomer(req.body);
  if (error) {
    throw new AppError(error, 400);
  }

  const id = parseId(req.params.id);
  const businessId = req.user.business_id;
  const existing = await Customer.findCustomerById(id, businessId);
  if (!existing) {
    throw new AppError("Customer not found", 404);
  }

  const creditLimit =
    req.body.creditLimit !== undefined && req.body.creditLimit !== ""
      ? Number(req.body.creditLimit)
      : existing.credit_limit;
  const openingBalance =
    req.body.openingBalance !== undefined && req.body.openingBalance !== ""
      ? Number(req.body.openingBalance)
      : existing.opening_balance;

  try {
    const customer = await Customer.updateCustomer(id, businessId, {
      name: req.body.name.trim(),
      phone: req.body.phone.trim(),
      email: req.body.email?.trim().toLowerCase(),
      address: req.body.address?.trim(),
      creditLimit,
      openingBalance,
      notes: req.body.notes?.trim(),
      isActive: parseBooleanField(req.body.isActive, existing.is_active),
    });

    res.json({
      message: "Customer profile updated successfully",
      customer,
    });
  } catch (err) {
    if (err?.code === "23505") {
      throw new AppError("A customer with this name already exists", 409);
    }
    throw err;
  }
}

export async function toggleCustomerStatus(req, res) {
  const id = parseId(req.params.id);
  const existing = await Customer.findCustomerById(id, req.user.business_id);
  if (!existing) {
    throw new AppError("Customer not found", 404);
  }

  const nextActive =
    req.body?.isActive !== undefined
      ? parseBooleanField(req.body.isActive, existing.is_active)
      : !existing.is_active;

  const customer = await Customer.updateCustomerStatus(
    id,
    req.user.business_id,
    nextActive,
  );

  res.json({
    message: `Customer ${nextActive ? "activated" : "deactivated"} successfully`,
    customer,
  });
}

export async function deleteCustomer(req, res) {
  const deleted = await Customer.deleteCustomer(
    parseId(req.params.id),
    req.user.business_id,
  );
  if (!deleted) {
    throw new AppError("Customer not found", 404);
  }

  res.json({
    message: "Customer deleted successfully",
    deleted,
  });
}

export async function addKhataEntry(req, res) {
  const customerId = parseId(req.params.id);
  const businessId = req.user.business_id;
  const existing = await Customer.findCustomerById(customerId, businessId);
  if (!existing) {
    throw new AppError("Customer not found", 404);
  }

  const error = validateKhataEntry(req.body);
  if (error) {
    throw new AppError(error, 400);
  }

  const entryType = req.body.entryType.trim();
  const entry = await Customer.addKhataEntry({
    businessId,
    customerId,
    entryType,
    amount: Number(req.body.amount),
    paymentMethod: req.body.paymentMethod?.trim() || "Cash",
    referenceNo: req.body.referenceNo?.trim(),
    notes: req.body.notes?.trim(),
    entryDate: req.body.entryDate?.trim() || todayIso(),
    createdBy: req.user.id,
  });

  await syncKhataEntryJournal(entry, existing, req.user.id);

  const customer = await Customer.findCustomerById(customerId, businessId);
  res.status(201).json({
    message:
      entryType === "payment"
        ? "Payment collection recorded"
        : "Khata credit entry recorded",
    entry,
    customer,
  });
}

export async function deleteKhataEntry(req, res) {
  const customerId = parseId(req.params.id);
  const entryId = parseId(req.params.entryId, "khata entry id");
  const businessId = req.user.business_id;

  const deleted = await Customer.deleteKhataEntry(
    entryId,
    customerId,
    businessId,
  );
  if (!deleted) {
    throw new AppError("Khata entry not found", 404);
  }

  await removeJournalBySource(businessId, "khata_payment", entryId);

  const customer = await Customer.findCustomerById(customerId, businessId);
  res.json({
    message: "Khata entry deleted successfully",
    deleted,
    customer,
  });
}
