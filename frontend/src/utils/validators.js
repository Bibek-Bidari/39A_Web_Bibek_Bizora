const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;
const SKU_REGEX = /^[A-Za-z0-9_-]{2,60}$/;
const PASSWORD_STRENGTH_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;

export const BUSINESS_TYPE_OPTIONS = [
  "Retail Shop",
  "Wholesale",
  "Pharmacy",
  "Service Business",
  "Other",
];

export const PRODUCT_CATEGORY_OPTIONS = [
  "Groceries",
  "Beverages",
  "Medicine",
  "Electronics",
  "Personal Care",
  "Stationery",
  "Services",
  "Other",
];

export const PRODUCT_UNIT_OPTIONS = [
  "pcs",
  "kg",
  "box",
  "pack",
  "bottle",
  "liter",
];

export const TEAM_ROLE_OPTIONS = ["accountant", "staff"];

export function validateLogin({ email, password }) {
  const errors = {};

  if (!email.trim()) {
    errors.email = "Email is required";
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.email = "Enter a valid email address";
  }

  if (!password) {
    errors.password = "Password is required";
  }

  return errors;
}

export function validateRegister({
  name,
  businessName,
  businessType,
  email,
  phone,
  password,
  confirmPassword,
  acceptedTerms,
}) {
  const errors = {};

  if (name.trim().length < 2 || name.trim().length > 100) {
    errors.name = "Full name must be between 2 and 100 characters";
  }

  if (businessName.trim().length < 2 || businessName.trim().length > 120) {
    errors.businessName =
      "Business or store name must be between 2 and 120 characters";
  }

  if (!BUSINESS_TYPE_OPTIONS.includes(businessType)) {
    errors.businessType = "Please select a business type";
  }

  if (!email.trim()) {
    errors.email = "Email is required";
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.email = "Enter a valid email address";
  }

  const digits = phone.replace(/\D/g, "");
  if (!phone.trim()) {
    errors.phone = "Phone number is required";
  } else if (
    !PHONE_REGEX.test(phone.trim()) ||
    digits.length < 7 ||
    digits.length > 15
  ) {
    errors.phone = "Enter a valid phone number (7–15 digits)";
  }

  if (password.length < 8) {
    errors.password = "Password must be at least 8 characters";
  } else if (password.length > 72) {
    errors.password = "Password must be at most 72 characters";
  } else if (!PASSWORD_STRENGTH_REGEX.test(password)) {
    errors.password =
      "Password must include at least one letter and one number";
  }

  if (confirmPassword !== password) {
    errors.confirmPassword = "Passwords do not match";
  }

  if (!acceptedTerms) {
    errors.acceptedTerms = "You must agree to the Terms and Conditions";
  }

  return errors;
}

export function validateProduct({
  sku,
  name,
  category,
  unit,
  costPrice,
  sellingPrice,
  stockQty,
  reorderLevel,
}) {
  const errors = {};

  if (!SKU_REGEX.test(sku.trim())) {
    errors.sku = "SKU must be 2–60 letters, numbers, hyphens, or underscores";
  }

  if (name.trim().length < 2 || name.trim().length > 120) {
    errors.name = "Product name must be between 2 and 120 characters";
  }

  if (!PRODUCT_CATEGORY_OPTIONS.includes(category)) {
    errors.category = "Select a product category";
  }

  if (!PRODUCT_UNIT_OPTIONS.includes(unit)) {
    errors.unit = "Select a product unit";
  }

  const parsedCost = Number(costPrice === "" ? 0 : costPrice);
  if (!Number.isFinite(parsedCost) || parsedCost < 0) {
    errors.costPrice = "Cost price must be 0 or greater";
  }

  const parsedSelling = Number(sellingPrice);
  if (
    sellingPrice === "" ||
    !Number.isFinite(parsedSelling) ||
    parsedSelling < 0
  ) {
    errors.sellingPrice = "Enter a valid selling price (0 or greater)";
  }

  const parsedStock = Number(stockQty);
  if (
    stockQty === "" ||
    !Number.isInteger(parsedStock) ||
    parsedStock < 0
  ) {
    errors.stockQty = "Stock quantity must be a whole number (0 or greater)";
  }

  const parsedReorder = Number(reorderLevel === "" ? 5 : reorderLevel);
  if (!Number.isInteger(parsedReorder) || parsedReorder < 0) {
    errors.reorderLevel = "Reorder level must be a whole number (0 or greater)";
  }

  return errors;
}

export function validateTeamMember({ name, email, phone, password, role }) {
  const errors = {};

  if (name.trim().length < 2 || name.trim().length > 100) {
    errors.name = "Full name must be between 2 and 100 characters";
  }

  if (!email.trim()) {
    errors.email = "Email is required";
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.email = "Enter a valid email address";
  }

  const digits = phone.replace(/\D/g, "");
  if (!phone.trim()) {
    errors.phone = "Phone number is required";
  } else if (
    !PHONE_REGEX.test(phone.trim()) ||
    digits.length < 7 ||
    digits.length > 15
  ) {
    errors.phone = "Enter a valid phone number (7–15 digits)";
  }

  if (password.length < 8) {
    errors.password = "Password must be at least 8 characters";
  } else if (password.length > 72) {
    errors.password = "Password must be at most 72 characters";
  } else if (!PASSWORD_STRENGTH_REGEX.test(password)) {
    errors.password =
      "Password must include at least one letter and one number";
  }

  if (!TEAM_ROLE_OPTIONS.includes(role)) {
    errors.role = "Select accountant or staff";
  }

  return errors;
}
