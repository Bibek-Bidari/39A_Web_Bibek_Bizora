import bcrypt from "bcryptjs";
import { AppError } from "../utils/appError.js";
import { validateRegister, validateLogin } from "../utils/validator.js";
import {
  signToken,
  COOKIE_NAME,
  cookieOptions,
  clearCookieOptions,
} from "../utils/token.js";
import {
  createOwnerWithBusiness,
  findByEmail,
  findByEmailOrPhone,
  findById,
} from "../models/userModel.js";

export async function register(req, res) {
  const error = validateRegister(req.body);
  if (error) {
    throw new AppError(error, 400);
  }

  const name = req.body.name.trim();
  const businessName = req.body.businessName.trim();
  const businessType = req.body.businessType.trim();
  const email = req.body.email.trim().toLowerCase();
  const phone = req.body.phone.trim();

  const existing = await findByEmail(email);
  if (existing) {
    throw new AppError("Email already registered", 409);
  }

  const passwordHash = await bcrypt.hash(req.body.password, 10);
  const user = await createOwnerWithBusiness({
    name,
    businessName,
    tradeName: req.body.tradeName?.trim(),
    entityStructure: req.body.entityStructure?.trim(),
    businessType,
    establishedDate: req.body.establishedDate?.trim(),
    calendarMode: req.body.calendarMode?.trim(),
    province: req.body.province?.trim(),
    district: req.body.district?.trim(),
    municipality: req.body.municipality?.trim(),
    taxMode: req.body.taxMode?.trim(),
    vatNumber: req.body.vatNumber?.trim(),
    fiscalYearStart: req.body.fiscalYearStart?.trim(),
    invoicePrefix: req.body.invoicePrefix?.trim(),
    startingSequence: req.body.startingSequence,
    posRegisterLabel: req.body.posRegisterLabel?.trim(),
    currency: req.body.currency?.trim(),
    openingCashDrawer: req.body.openingCashDrawer,
    defaultKhataLimit: req.body.defaultKhataLimit,
    enableFonepay: req.body.enableFonepay,
    enableLowStockAlerts: req.body.enableLowStockAlerts,
    branchName: req.body.branchName?.trim(),
    branchLocation: req.body.branchLocation?.trim(),
    designation: req.body.designation?.trim(),
    citizenshipNo: req.body.citizenshipNo?.trim(),
    alternatePhone: req.body.alternatePhone?.trim(),
    email,
    phone,
    passwordHash,
  });

  res.status(201).json({
    message: "Business account registered successfully",
    user,
  });
}

export async function login(req, res) {
  const error = validateLogin(req.body);
  if (error) {
    throw new AppError(error, 400);
  }

  const identifier = (req.body.identifier ?? req.body.email).trim();
  const user = await findByEmailOrPhone(identifier);
  const passwordMatches = user
    ? await bcrypt.compare(req.body.password, user.password_hash)
    : false;

  if (!user || !passwordMatches) {
    throw new AppError("Invalid credentials", 401);
  }

  if (user.is_active === false) {
    throw new AppError(
      "Your account has been deactivated. Please contact your business owner.",
      403,
    );
  }

  const token = signToken(user.id);
  res.cookie(COOKIE_NAME, token, cookieOptions);

  res.json({
    message: "Logged in successfully",
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      designation: user.designation,
      is_active: user.is_active,
      business_id: user.business_id,
      branch_id: user.branch_id,
      business_name: user.business_name,
      trade_name: user.trade_name,
      business_type: user.business_type,
      tax_mode: user.tax_mode,
      vat_number: user.vat_number,
      branch_name: user.branch_name,
      created_at: user.created_at,
    },
  });
}

export async function me(req, res) {
  const user = await findById(req.userId);
  if (!user) {
    throw new AppError("User no longer exists", 401);
  }
  res.json({ user });
}

export function logout(req, res) {
  res.clearCookie(COOKIE_NAME, clearCookieOptions);
  res.json({ message: "Logged out successfully" });
}
