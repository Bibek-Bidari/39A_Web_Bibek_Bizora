import path from "node:path";
import { AppError } from "../utils/appError.js";
import { validatePurchase } from "../utils/validator.js";
import {
  buildUploadUrl,
  removeMulterFile,
  removeUpload,
  uploadPath,
} from "../utils/files.js";
import * as Purchase from "../models/purchaseModel.js";
import {
  removeJournalBySource,
  syncPurchaseJournal,
} from "../models/accountingModel.js";

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new AppError("Invalid purchase id", 400);
  }
  return id;
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function resolvePaymentStatus(totalAmount, paidAmount, requested) {
  if (requested) return requested;
  if (paidAmount >= totalAmount) return "Paid";
  if (paidAmount > 0) return "Partial";
  return "Unpaid";
}

function publicPurchase(purchase) {
  if (!purchase) return purchase;
  const { bill_path: billPath, ...rest } = purchase;
  return { ...rest, has_bill: Boolean(billPath) };
}

export async function getPurchases(req, res) {
  const { search, paymentStatus } = req.query;
  const businessId = req.user.business_id;
  const [purchases, summary] = await Promise.all([
    Purchase.findAllPurchases({ businessId, search, paymentStatus }),
    Purchase.getPurchaseSummary(businessId),
  ]);

  res.json({
    purchases: purchases.map(publicPurchase),
    summary,
  });
}

export async function getPurchaseById(req, res) {
  const purchase = await Purchase.findPurchaseById(
    parseId(req.params.id),
    req.user.business_id,
  );
  if (!purchase) {
    throw new AppError("Purchase bill not found", 404);
  }
  res.json({ purchase: publicPurchase(purchase) });
}

export async function createPurchase(req, res) {
  const error = validatePurchase(req.body);
  if (error) {
    removeMulterFile(req.file);
    throw new AppError(error, 400);
  }

  const totalAmount = Number(req.body.totalAmount);
  const paidAmount = Number(req.body.paidAmount ?? 0);
  const vatInputCredit =
    req.body.vatInputCredit !== undefined && req.body.vatInputCredit !== ""
      ? Number(req.body.vatInputCredit)
      : Number((totalAmount - totalAmount / 1.13).toFixed(2));
  const billPath = req.file
    ? buildUploadUrl("documents", req.file.filename)
    : undefined;
  const billName = req.file?.originalname || undefined;

  try {
    const purchase = await Purchase.createPurchase({
      businessId: req.user.business_id,
      branchId: req.user.branch_id,
      billNumber: req.body.billNumber.trim().toUpperCase(),
      supplierName: req.body.supplierName.trim(),
      itemCount: Number(req.body.itemCount ?? 1),
      totalAmount,
      paidAmount,
      vatInputCredit,
      paymentStatus: resolvePaymentStatus(
        totalAmount,
        paidAmount,
        req.body.paymentStatus?.trim(),
      ),
      purchaseDate: req.body.purchaseDate?.trim() || todayIso(),
      billPath,
      billName,
      notes: req.body.notes?.trim(),
      createdBy: req.user.id,
    });

    await syncPurchaseJournal(purchase, req.user.id);

    res.status(201).json({
      message: "Purchase recorded",
      purchase: publicPurchase(purchase),
    });
  } catch (err) {
    removeMulterFile(req.file);
    if (err.code === "23505") {
      throw new AppError("A purchase with this bill number already exists", 409);
    }
    throw err;
  }
}

export async function updatePurchase(req, res) {
  const id = parseId(req.params.id);
  const error = validatePurchase(req.body);
  if (error) {
    removeMulterFile(req.file);
    throw new AppError(error, 400);
  }

  const existing = await Purchase.findPurchaseById(id, req.user.business_id);
  if (!existing) {
    removeMulterFile(req.file);
    throw new AppError("Purchase bill not found", 404);
  }

  if (req.user.role === "staff" && existing.created_by !== req.user.id) {
    removeMulterFile(req.file);
    throw new AppError("Staff can only edit purchase bills they created", 403);
  }

  const totalAmount = Number(req.body.totalAmount);
  const paidAmount = Number(req.body.paidAmount ?? 0);
  const vatInputCredit =
    req.body.vatInputCredit !== undefined && req.body.vatInputCredit !== ""
      ? Number(req.body.vatInputCredit)
      : Number((totalAmount - totalAmount / 1.13).toFixed(2));
  const billPath = req.file
    ? buildUploadUrl("documents", req.file.filename)
    : undefined;
  const billName = req.file?.originalname || undefined;

  try {
    const updated = await Purchase.updatePurchase(id, req.user.business_id, {
      billNumber: req.body.billNumber.trim().toUpperCase(),
      supplierName: req.body.supplierName.trim(),
      itemCount: Number(req.body.itemCount ?? 1),
      totalAmount,
      paidAmount,
      vatInputCredit,
      paymentStatus: resolvePaymentStatus(
        totalAmount,
        paidAmount,
        req.body.paymentStatus?.trim(),
      ),
      purchaseDate: req.body.purchaseDate?.trim() || existing.purchase_date,
      billPath,
      billName,
      notes: req.body.notes?.trim(),
    });

    if (billPath && existing.bill_path) {
      await removeUpload(existing.bill_path);
    }

    await syncPurchaseJournal(updated, req.user.id);

    res.json({
      message: "Purchase updated",
      purchase: publicPurchase(updated),
    });
  } catch (err) {
    removeMulterFile(req.file);
    if (err.code === "23505") {
      throw new AppError("A purchase with this bill number already exists", 409);
    }
    throw err;
  }
}

export async function downloadPurchaseBill(req, res, next) {
  const purchase = await Purchase.findPurchaseById(
    parseId(req.params.id),
    req.user.business_id,
  );
  if (!purchase) {
    throw new AppError("Purchase bill not found", 404);
  }
  if (!purchase.bill_path) {
    throw new AppError("No supplier bill uploaded for this purchase", 404);
  }

  const ext = path.extname(purchase.bill_path).toLowerCase();
  res.sendFile(
    uploadPath(purchase.bill_path),
    {
      headers: {
        "Content-Disposition": `inline; filename="${purchase.bill_number}${ext}"`,
      },
    },
    (err) => {
      if (err && !res.headersSent) {
        next(new AppError("Uploaded bill file not found", 404));
      }
    },
  );
}

export async function removePurchaseBill(req, res) {
  const id = parseId(req.params.id);
  const existing = await Purchase.findPurchaseById(id, req.user.business_id);
  if (!existing) {
    throw new AppError("Purchase bill not found", 404);
  }

  if (req.user.role === "staff" && existing.created_by !== req.user.id) {
    throw new AppError("Only the owner, accountant, or creator can remove this file", 403);
  }

  const updated = await Purchase.setPurchaseBill(id, req.user.business_id, null, null);
  await removeUpload(existing.bill_path);
  res.json({
    message: "Uploaded supplier bill removed",
    purchase: publicPurchase(updated),
  });
}

export async function deletePurchase(req, res) {
  const id = parseId(req.params.id);
  const existing = await Purchase.findPurchaseById(id, req.user.business_id);
  if (!existing) {
    throw new AppError("Purchase bill not found", 404);
  }

  if (
    req.user.role !== "owner" &&
    (existing.created_by !== req.user.id || existing.payment_status !== "Unpaid")
  ) {
    throw new AppError(
      "Only the owner or the creator of an unpaid purchase bill can delete it",
      403,
    );
  }

  const deleted = await Purchase.deletePurchase(id, req.user.business_id);
  await removeJournalBySource(req.user.business_id, "purchase", id);
  await removeUpload(deleted?.bill_path);
  res.json({ message: "Purchase deleted", purchase: deleted });
}
