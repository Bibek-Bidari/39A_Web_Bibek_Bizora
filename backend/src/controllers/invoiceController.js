import { AppError } from "../utils/appError.js";
import {
  validateInvoiceCreate,
  validateInvoicePaymentUpdate,
} from "../utils/validator.js";
import * as Invoice from "../models/invoiceModel.js";
import {
  removeJournalBySource,
  syncInvoiceJournal,
} from "../models/accountingModel.js";

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new AppError("Invalid invoice id", 400);
  }
  return id;
}

export async function getInvoices(req, res) {
  const { search, paymentStatus, status } = req.query;
  const businessId = req.user.business_id;
  const [invoices, summary] = await Promise.all([
    Invoice.findAllInvoices({ businessId, search, paymentStatus, status }),
    Invoice.getInvoiceSummary(businessId),
  ]);
  res.json({ invoices, summary });
}

export async function getInvoiceById(req, res) {
  const invoice = await Invoice.findInvoiceById(
    parseId(req.params.id),
    req.user.business_id,
  );
  if (!invoice) {
    throw new AppError("Invoice not found", 404);
  }
  res.json({ invoice });
}

export async function createInvoice(req, res) {
  const error = validateInvoiceCreate(req.body);
  if (error) {
    throw new AppError(error, 400);
  }

  const status = req.body.status === "Held" ? "Held" : "Completed";
  const invoice = await Invoice.createInvoice({
    businessId: req.user.business_id,
    branchId: req.user.branch_id,
    customerName: req.body.customerName.trim(),
    customerPhone: req.body.customerPhone?.trim(),
    customerAddress: req.body.customerAddress?.trim(),
    paymentMode: req.body.paymentMode.trim(),
    status,
    discount: Number(req.body.discount ?? 0),
    amountPaid: Number(req.body.amountPaid ?? 0),
    items: req.body.items,
    createdBy: req.user.id,
    verifiedBy: req.user.role === "owner" || req.user.role === "accountant" ? req.user.id : null,
  });

  await syncInvoiceJournal(invoice, req.user.id);

  res.status(201).json({ message: "Invoice generated", invoice });
}

export async function updateInvoicePayment(req, res) {
  const id = parseId(req.params.id);
  const error = validateInvoicePaymentUpdate(req.body);
  if (error) {
    throw new AppError(error, 400);
  }

  const existing = await Invoice.findInvoiceById(id, req.user.business_id);
  if (!existing) {
    throw new AppError("Invoice not found", 404);
  }

  if (
    req.user.role === "staff" &&
    existing.created_by !== req.user.id
  ) {
    throw new AppError(
      "Staff can only update payments on invoices they created",
      403,
    );
  }

  const invoice = await Invoice.updateInvoicePayment(id, req.user.business_id, {
    paymentStatus: req.body.paymentStatus?.trim(),
    amountPaid:
      req.body.amountPaid !== undefined ? Number(req.body.amountPaid) : undefined,
    status: req.body.status?.trim(),
    verifiedBy:
      req.user.role === "owner" || req.user.role === "accountant"
        ? req.user.id
        : undefined,
  });

  await syncInvoiceJournal(invoice, req.user.id);

  res.json({ message: "Invoice updated", invoice });
}

export async function requestModification(req, res) {
  const id = parseId(req.params.id);
  const note = String(req.body?.note || "").trim();
  if (note.length < 3) {
    throw new AppError("Please enter a brief modification reason", 400);
  }

  const invoice = await Invoice.requestInvoiceModification(
    id,
    req.user.business_id,
    note,
  );
  if (!invoice) {
    throw new AppError("Invoice not found", 404);
  }
  res.json({ message: "Modification request submitted", invoice });
}

export async function reprintInvoice(req, res) {
  const invoice = await Invoice.incrementInvoiceReprint(
    parseId(req.params.id),
    req.user.business_id,
  );
  if (!invoice) {
    throw new AppError("Invoice not found", 404);
  }
  res.json({ message: "Reprint recorded", invoice });
}

export async function deleteInvoice(req, res) {
  const id = parseId(req.params.id);
  const existing = await Invoice.findInvoiceById(id, req.user.business_id);
  if (!existing) {
    throw new AppError("Invoice not found", 404);
  }

  // Admin (owner) can delete any invoice; staff/accountant can delete their own Held bills
  if (
    req.user.role !== "owner" &&
    (existing.created_by !== req.user.id || existing.status !== "Held")
  ) {
    throw new AppError(
      "Only the owner can delete completed invoices; staff can delete their own held bills",
      403,
    );
  }

  const deleted = await Invoice.deleteInvoice(id, req.user.business_id);
  await removeJournalBySource(req.user.business_id, "sale", id);
  res.json({ message: "Invoice deleted", invoice: deleted });
}
