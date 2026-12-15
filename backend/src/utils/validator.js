const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;
const SKU_REGEX = /^[A-Za-z0-9_-]{2,60}$/;
const PASSWORD_STRENGTH_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;

export const BUSINESS_TYPES = [
  "Retail Shop",
  "Wholesale",
  "Pharmacy",
  "Service Business",
  "Other",
];

export const PRODUCT_CATEGORIES = [
  "Groceries",
  "Beverages",
  "Medicine",
  "Electronics",
  "Personal Care",
  "Stationery",
  "Services",
  "Other",
];

export const PRODUCT_UNITS = ["pcs", "kg", "box", "pack", "bottle", "liter"];

export const TEAM_ASSIGNABLE_ROLES = ["accountant", "staff"];

function validateEmailAndPhone(email, phone) {
  if (typeof email !== "string" || !EMAIL_REGEX.test(email.trim())) {
    return "Email is not valid";
  }

  if (typeof phone !== "string") {
    return "Enter a valid phone number";
  }

  const digits = phone.replace(/\D/g, "");
  if (!PHONE_REGEX.test(phone.trim()) || digits.length < 7 || digits.length > 15) {
    return "Enter a valid phone number";
  }

  return null;
}

function validatePasswordStrength(password) {
  if (typeof password !== "string" || password.length < 8) {
    return "Password must be at least 8 characters";
  }

  if (password.length > 72) {
    return "Password must be at most 72 characters";
  }

  if (!PASSWORD_STRENGTH_REGEX.test(password)) {
    return "Password must include at least one letter and one number";
  }

  return null;
}

export function validateRegister(body) {
  const {
    name,
    businessName,
    businessType,
    email,
    phone,
    password,
    confirmPassword,
    vatNumber,
    acceptedTerms,
  } = body ?? {};

  if (
    typeof name !== "string" ||
    typeof businessName !== "string" ||
    typeof businessType !== "string" ||
    typeof email !== "string" ||
    typeof phone !== "string" ||
    typeof password !== "string"
  ) {
    return "All registration fields are required";
  }

  if (name.trim().length < 2 || name.trim().length > 100) {
    return "Full name must be between 2 and 100 characters";
  }

  if (businessName.trim().length < 2 || businessName.trim().length > 120) {
    return "Business or store name must be between 2 and 120 characters";
  }

  if (!BUSINESS_TYPES.includes(businessType.trim())) {
    return "Please select a valid business type";
  }

  const contactError = validateEmailAndPhone(email, phone);
  if (contactError) {
    return contactError;
  }

  const passwordError = validatePasswordStrength(password);
  if (passwordError) {
    return passwordError;
  }

  if (confirmPassword !== undefined && confirmPassword !== password) {
    return "Passwords do not match";
  }

  if (vatNumber !== undefined && String(vatNumber).trim() !== "") {
    const panDigits = String(vatNumber).replace(/\D/g, "");
    if (panDigits.length !== 9) {
      return "PAN / VAT number must be 9 digits";
    }
  }

  if (acceptedTerms !== true) {
    return "You must agree to the Terms and Conditions";
  }

  return null;
}

export function validateLogin(body) {
  const rawIdentifier = body?.identifier ?? body?.email;
  const password = body?.password;
  if (
    typeof rawIdentifier !== "string" ||
    typeof password !== "string" ||
    !rawIdentifier.trim() ||
    !password
  ) {
    return "Email or mobile number and password are required";
  }

  const trimmed = rawIdentifier.trim();
  if (trimmed.includes("@")) {
    if (!EMAIL_REGEX.test(trimmed)) {
      return "Email is not valid";
    }
  } else {
    const digits = trimmed.replace(/\D/g, "");
    if (!PHONE_REGEX.test(trimmed) || digits.length < 7 || digits.length > 15) {
      return "Enter a valid email or mobile number";
    }
  }

  return null;
}

export function validateProduct(body) {
  const {
    sku,
    name,
    category,
    unit,
    costPrice,
    sellingPrice,
    stockQty,
    reorderLevel,
  } = body ?? {};

  if (
    typeof sku !== "string" ||
    typeof name !== "string" ||
    typeof category !== "string" ||
    typeof unit !== "string"
  ) {
    return "SKU, name, category, and unit are required";
  }

  if (!SKU_REGEX.test(sku.trim())) {
    return "SKU must be 2–60 characters (letters, numbers, hyphens, underscores)";
  }

  if (name.trim().length < 2 || name.trim().length > 120) {
    return "Product name must be between 2 and 120 characters";
  }

  if (!PRODUCT_CATEGORIES.includes(category.trim())) {
    return "Please select a valid product category";
  }

  if (!PRODUCT_UNITS.includes(unit.trim())) {
    return "Please select a valid product unit";
  }

  const parsedCost = Number(costPrice ?? 0);
  const parsedSelling = Number(sellingPrice);
  const parsedStock = Number(stockQty ?? 0);
  const parsedReorder = Number(reorderLevel ?? 5);

  if (!Number.isFinite(parsedCost) || parsedCost < 0) {
    return "Cost price must be 0 or greater";
  }

  if (!Number.isFinite(parsedSelling) || parsedSelling < 0) {
    return "Selling price must be 0 or greater";
  }

  if (!Number.isInteger(parsedStock) || parsedStock < 0) {
    return "Stock quantity must be a whole number (0 or greater)";
  }

  if (!Number.isInteger(parsedReorder) || parsedReorder < 0) {
    return "Reorder level must be a whole number (0 or greater)";
  }

  return null;
}

export function validateTeamMember(body) {
  const { name, email, phone, password, role } = body ?? {};

  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof phone !== "string" ||
    typeof password !== "string" ||
    typeof role !== "string"
  ) {
    return "All team member fields are required";
  }

  if (name.trim().length < 2 || name.trim().length > 100) {
    return "Full name must be between 2 and 100 characters";
  }

  const contactError = validateEmailAndPhone(email, phone);
  if (contactError) {
    return contactError;
  }

  const passwordError = validatePasswordStrength(password);
  if (passwordError) {
    return passwordError;
  }

  if (!TEAM_ASSIGNABLE_ROLES.includes(role.trim())) {
    return "Role must be accountant or staff";
  }

  return null;
}

export function validateRoleUpdate(body) {
  const { role } = body ?? {};
  if (typeof role !== "string" || !TEAM_ASSIGNABLE_ROLES.includes(role.trim())) {
    return "Role must be accountant or staff";
  }
  return null;
}

export function validateTeamMemberUpdate(body) {
  const { name, phone, role } = body ?? {};

  if (
    typeof name !== "string" ||
    typeof phone !== "string" ||
    typeof role !== "string"
  ) {
    return "Name, phone, and role are required";
  }

  if (name.trim().length < 2 || name.trim().length > 100) {
    return "Full name must be between 2 and 100 characters";
  }

  const digits = phone.replace(/\D/g, "");
  if (!PHONE_REGEX.test(phone.trim()) || digits.length < 7 || digits.length > 15) {
    return "Enter a valid phone number";
  }

  if (!TEAM_ASSIGNABLE_ROLES.includes(role.trim())) {
    return "Role must be accountant or staff";
  }

  return null;
}
