import { AppError } from "../utils/appError.js";
import { parseBooleanField, validateSupplier } from "../utils/validator.js";
import * as Supplier from "../models/supplierModel.js";

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new AppError("Invalid supplier id", 400);
  }
  return id;
}

export async function getSuppliers(req, res) {
  const { search, status } = req.query;
  const businessId = req.user.business_id;

  const [suppliers, summary] = await Promise.all([
    Supplier.findAllSuppliers({ businessId, search, status }),
    Supplier.getSupplierSummary(businessId),
  ]);

  res.json({ suppliers, summary });
}

export async function getSupplierById(req, res) {
  const supplier = await Supplier.findSupplierById(
    parseId(req.params.id),
    req.user.business_id,
  );
  if (!supplier) {
    throw new AppError("Supplier not found", 404);
  }
  const purchases = await Supplier.findSupplierPurchases(
    supplier.name,
    req.user.business_id,
  );
  res.json({ supplier, purchases });
}

export async function createSupplier(req, res) {
  const error = validateSupplier(req.body);
  if (error) {
    throw new AppError(error, 400);
  }

  const openingBalance =
    req.body.openingBalance !== undefined && req.body.openingBalance !== ""
      ? Number(req.body.openingBalance)
      : 0;

  try {
    const supplier = await Supplier.createSupplier({
      businessId: req.user.business_id,
      name: req.body.name.trim(),
      contactPerson: req.body.contactPerson?.trim(),
      phone: req.body.phone.trim(),
      email: req.body.email?.trim().toLowerCase(),
      address: req.body.address?.trim(),
      vatPanNumber: req.body.vatPanNumber?.trim(),
      openingBalance,
      notes: req.body.notes?.trim(),
      isActive: parseBooleanField(req.body.isActive, true),
      createdBy: req.user.id,
    });

    res.status(201).json({
      message: "Supplier added successfully",
      supplier,
    });
  } catch (err) {
    if (err?.code === "23505") {
      throw new AppError("A supplier with this name already exists", 409);
    }
    throw err;
  }
}

export async function updateSupplier(req, res) {
  const error = validateSupplier(req.body);
  if (error) {
    throw new AppError(error, 400);
  }

  const id = parseId(req.params.id);
  const openingBalance =
    req.body.openingBalance !== undefined && req.body.openingBalance !== ""
      ? Number(req.body.openingBalance)
      : 0;

  try {
    const supplier = await Supplier.updateSupplier(id, req.user.business_id, {
      name: req.body.name.trim(),
      contactPerson: req.body.contactPerson?.trim(),
      phone: req.body.phone.trim(),
      email: req.body.email?.trim().toLowerCase(),
      address: req.body.address?.trim(),
      vatPanNumber: req.body.vatPanNumber?.trim(),
      openingBalance,
      notes: req.body.notes?.trim(),
      isActive: parseBooleanField(req.body.isActive, true),
    });

    if (!supplier) {
      throw new AppError("Supplier not found", 404);
    }

    res.json({
      message: "Supplier updated successfully",
      supplier,
    });
  } catch (err) {
    if (err?.code === "23505") {
      throw new AppError("A supplier with this name already exists", 409);
    }
    throw err;
  }
}

export async function toggleSupplierStatus(req, res) {
  const id = parseId(req.params.id);
  const existing = await Supplier.findSupplierById(id, req.user.business_id);
  if (!existing) {
    throw new AppError("Supplier not found", 404);
  }

  const nextActive =
    req.body?.isActive !== undefined
      ? parseBooleanField(req.body.isActive, existing.is_active)
      : !existing.is_active;

  const supplier = await Supplier.updateSupplierStatus(
    id,
    req.user.business_id,
    nextActive,
  );

  res.json({
    message: `Supplier ${nextActive ? "activated" : "deactivated"} successfully`,
    supplier,
  });
}

export async function deleteSupplier(req, res) {
  const deleted = await Supplier.deleteSupplier(
    parseId(req.params.id),
    req.user.business_id,
  );
  if (!deleted) {
    throw new AppError("Supplier not found", 404);
  }

  res.json({
    message: "Supplier deleted successfully",
    deleted,
  });
}
