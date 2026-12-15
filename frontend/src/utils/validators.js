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

export const ENTITY_STRUCTURE_OPTIONS = [
  "Sole Proprietorship (Private Firm)",
  "Partnership Firm",
  "Private Limited (Pvt. Ltd.)",
  "Public Limited",
  "Cooperative / Community Enterprise",
];

export const NEPAL_PROVINCES = [
  "Bagmati Province",
  "Koshi Province",
  "Madhesh Province",
  "Gandaki Province",
  "Lumbini Province",
  "Karnali Province",
  "Sudurpashchim Province",
];

export const PROVINCE_DISTRICTS = {
  "Bagmati Province": ["Kathmandu", "Lalitpur", "Bhaktapur", "Chitwan", "Kavrepalanchok"],
  "Koshi Province": ["Morang", "Sunsari", "Jhapa", "Ilam"],
  "Madhesh Province": ["Parsa", "Dhanusha", "Bara", "Saptari"],
  "Gandaki Province": ["Kaski", "Tanahun", "Gorkha", "Syangja"],
  "Lumbini Province": ["Rupandehi", "Banke", "Dang", "Palpa"],
  "Karnali Province": ["Surkhet", "Jumla", "Dailekh"],
  "Sudurpashchim Province": ["Kailali", "Kanchanpur", "Dadeldhura"],
};

export const DESIGNATION_OPTIONS = [
  "Proprietor / Owner",
  "Managing Director",
  "Partner",
  "Authorized Signatory",
];

export const CURRENCY_OPTIONS = [
  "Nepalese Rupee (NPR)",
  "Indian Rupee (INR)",
  "US Dollar (USD)",
];

export const CALENDAR_MODE_OPTIONS = [
  "Bikram Sambat (B.S.) + A.D.",
  "A.D. (Gregorian) Only",
  "Bikram Sambat (B.S.) Only",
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

export function validateLogin({ identifier, email, password }) {
  const errors = {};
  const raw = (identifier ?? email ?? "").trim();

  if (!raw) {
    errors.identifier = "Email or mobile number is required";
  } else if (raw.includes("@")) {
    if (!EMAIL_REGEX.test(raw)) {
      errors.identifier = "Enter a valid email address";
    }
  } else {
    const digits = raw.replace(/\D/g, "");
    if (!PHONE_REGEX.test(raw) || digits.length < 7 || digits.length > 15) {
      errors.identifier = "Enter a valid email or 10-digit mobile number";
    }
  }

  if (!password) {
    errors.password = "Password is required";
  }

  return errors;
}

export function validateRegisterStep1(form) {
  const errors = {};

  if (form.businessName.trim().length < 2 || form.businessName.trim().length > 120) {
    errors.businessName = "Business legal name must be between 2 and 120 characters";
  }

  if (!form.entityStructure) {
    errors.entityStructure = "Please select your business entity structure";
  }

  if (!BUSINESS_TYPE_OPTIONS.includes(form.businessType)) {
    errors.businessType = "Please select an industry / sector";
  }

  if (!form.province) {
    errors.province = "Select a registered province";
  }

  if (!form.district) {
    errors.district = "Select a district";
  }

  if (form.municipality.trim().length < 2) {
    errors.municipality = "Enter your municipality / local ward";
  }

  return errors;
}

export function validateRegisterStep2(form) {
  const errors = {};

  if (form.name.trim().length < 2 || form.name.trim().length > 100) {
    errors.name = "Owner full name must be between 2 and 100 characters";
  }

  const digits = form.phone.replace(/\D/g, "");
  if (!form.phone.trim()) {
    errors.phone = "Primary mobile number is required";
  } else if (!PHONE_REGEX.test(form.phone.trim()) || digits.length < 7 || digits.length > 15) {
    errors.phone = "Enter a valid Nepali mobile number (e.g. 9801234567)";
  }

  if (!form.email.trim()) {
    errors.email = "Owner email address is required";
  } else if (!EMAIL_REGEX.test(form.email.trim())) {
    errors.email = "Enter a valid email address";
  }

  if (form.password.length < 8) {
    errors.password = "Password must be at least 8 characters";
  } else if (form.password.length > 72) {
    errors.password = "Password must be at most 72 characters";
  } else if (!PASSWORD_STRENGTH_REGEX.test(form.password)) {
    errors.password = "Password must include at least one letter and one number";
  }

  if (form.confirmPassword !== form.password) {
    errors.confirmPassword = "Passwords do not match";
  }

  return errors;
}

export function validateRegisterStep3(form) {
  const errors = {};
  const digits = form.vatNumber.replace(/\D/g, "");

  if (!form.vatNumber.trim()) {
    errors.vatNumber = "9-digit PAN / VAT number is required";
  } else if (digits.length !== 9) {
    errors.vatNumber = "PAN / VAT number must be exactly 9 digits";
  }

  return errors;
}

export function validateRegisterStep4(form) {
  const errors = {};

  if (!form.branchName.trim()) {
    errors.branchName = "Primary branch name is required";
  }

  if (!form.acceptedTerms) {
    errors.acceptedTerms = "You must agree to the Terms and Conditions";
  }

  return errors;
}

export function validateRegister(form) {
  return {
    ...validateRegisterStep1(form),
    ...validateRegisterStep2(form),
    ...validateRegisterStep3(form),
    ...validateRegisterStep4(form),
  };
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

export function validateTeamMemberUpdate({ name, phone, role }) {
  const errors = {};

  if (name.trim().length < 2 || name.trim().length > 100) {
    errors.name = "Full name must be between 2 and 100 characters";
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

  if (!TEAM_ROLE_OPTIONS.includes(role)) {
    errors.role = "Select accountant or staff";
  }

  return errors;
}
