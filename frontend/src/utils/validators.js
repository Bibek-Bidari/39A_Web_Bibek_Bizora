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

export const PURCHASE_PAYMENT_OPTIONS = ["Paid", "Partial", "Unpaid"];
export const INVOICE_PAYMENT_OPTIONS = ["Paid", "Partial", "Unpaid"];
export const INVOICE_STATUS_OPTIONS = ["Completed", "Held"];
export const KHATA_PAYMENT_METHOD_OPTIONS = [
  "Cash",
  "Fonepay",
  "Bank Transfer",
  "Card",
  "Adjustment",
];
export const EXPENSE_CATEGORY_OPTIONS = [
  "Rent",
  "Utilities",
  "Salaries",
  "Transport & Delivery",
  "Marketing",
  "Office Supplies",
  "Maintenance",
  "Taxes & Fees",
  "Other",
];
export const EXPENSE_PAYMENT_METHOD_OPTIONS = [
  "Cash",
  "Fonepay",
  "Bank Transfer",
  "Card",
  "Petty Cash",
];
export const ACCOUNT_TYPE_OPTIONS = [
  "Asset",
  "Liability",
  "Equity",
  "Revenue",
  "Expense",
];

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

export function validateProfileUpdate({ name, phone }) {
  const errors = {};
  if (name.trim().length < 2 || name.trim().length > 100) {
    errors.name = "Full name must be between 2 and 100 characters";
  }
  const digits = phone.replace(/\D/g, "");
  if (!phone.trim()) {
    errors.phone = "Phone number is required";
  } else if (!PHONE_REGEX.test(phone.trim()) || digits.length < 7 || digits.length > 15) {
    errors.phone = "Enter a valid phone number (7–15 digits)";
  }
  return errors;
}

export function validatePasswordChange({
  currentPassword,
  newPassword,
  confirmPassword,
}) {
  const errors = {};
  if (!currentPassword) {
    errors.currentPassword = "Current password is required";
  }
  if (newPassword.length < 8) {
    errors.newPassword = "New password must be at least 8 characters";
  } else if (!PASSWORD_STRENGTH_REGEX.test(newPassword)) {
    errors.newPassword =
      "New password must include at least one letter and one number";
  }
  if (confirmPassword !== newPassword) {
    errors.confirmPassword = "Passwords do not match";
  }
  return errors;
}

export function validatePurchase({
  billNumber,
  supplierName,
  itemCount,
  totalAmount,
  paidAmount,
}) {
  const errors = {};
  if (billNumber.trim().length < 2 || billNumber.trim().length > 60) {
    errors.billNumber = "Bill number must be 2–60 characters";
  }
  if (supplierName.trim().length < 2 || supplierName.trim().length > 120) {
    errors.supplierName = "Supplier name must be 2–120 characters";
  }
  const parsedItems = Number(itemCount);
  if (!Number.isInteger(parsedItems) || parsedItems < 1) {
    errors.itemCount = "Item count must be at least 1";
  }
  const parsedTotal = Number(totalAmount);
  if (totalAmount === "" || !Number.isFinite(parsedTotal) || parsedTotal <= 0) {
    errors.totalAmount = "Total amount must be greater than 0";
  }
  const parsedPaid = Number(paidAmount === "" ? 0 : paidAmount);
  if (
    !Number.isFinite(parsedPaid) ||
    parsedPaid < 0 ||
    (Number.isFinite(parsedTotal) && parsedPaid > parsedTotal)
  ) {
    errors.paidAmount = "Paid amount must be between 0 and total amount";
  }
  return errors;
}

export function validateForgot({ email }) {
  const errors = {};
  if (!email.trim()) {
    errors.email = "Email is required";
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.email = "Enter a valid email address";
  }
  return errors;
}

export function validateReset({ password, confirmPassword }) {
  const errors = {};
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
  return errors;
}

export function validateSupplier({
  name,
  phone,
  email,
  vatPanNumber,
  openingBalance,
}) {
  const errors = {};
  if (!name.trim() || name.trim().length < 2 || name.trim().length > 120) {
    errors.name = "Supplier name must be 2–120 characters";
  }

  const phoneDigits = phone.replace(/\D/g, "");
  if (!phone.trim()) {
    errors.phone = "Phone number is required";
  } else if (
    !PHONE_REGEX.test(phone.trim()) ||
    phoneDigits.length < 7 ||
    phoneDigits.length > 15
  ) {
    errors.phone = "Enter a valid phone number (7–15 digits)";
  }

  if (email.trim() && !EMAIL_REGEX.test(email.trim())) {
    errors.email = "Enter a valid email address";
  }

  if (vatPanNumber.trim()) {
    const panDigits = vatPanNumber.replace(/\D/g, "");
    if (panDigits.length !== 9) {
      errors.vatPanNumber = "PAN / VAT number must be 9 digits";
    }
  }

  if (openingBalance !== "") {
    const parsed = Number(openingBalance);
    if (!Number.isFinite(parsed) || parsed < 0) {
      errors.openingBalance = "Opening balance must be 0 or greater";
    }
  }

  return errors;
}

export function validateCustomer({
  name,
  phone,
  email,
  creditLimit,
  openingBalance,
}) {
  const errors = {};
  if (!name.trim() || name.trim().length < 2 || name.trim().length > 120) {
    errors.name = "Customer name must be 2–120 characters";
  }

  const phoneDigits = phone.replace(/\D/g, "");
  if (!phone.trim()) {
    errors.phone = "Phone number is required";
  } else if (
    !PHONE_REGEX.test(phone.trim()) ||
    phoneDigits.length < 7 ||
    phoneDigits.length > 15
  ) {
    errors.phone = "Enter a valid phone number (7–15 digits)";
  }

  if (email.trim() && !EMAIL_REGEX.test(email.trim())) {
    errors.email = "Enter a valid email address";
  }

  if (creditLimit !== "") {
    const parsedLimit = Number(creditLimit);
    if (!Number.isFinite(parsedLimit) || parsedLimit < 0) {
      errors.creditLimit = "Credit limit must be 0 or greater";
    }
  }

  if (openingBalance !== "") {
    const parsedBalance = Number(openingBalance);
    if (!Number.isFinite(parsedBalance) || parsedBalance < 0) {
      errors.openingBalance = "Opening balance must be 0 or greater";
    }
  }

  return errors;
}

export function validateKhataEntry({ amount, entryDate }) {
  const errors = {};
  const parsedAmount = Number(amount);
  if (amount === "" || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    errors.amount = "Amount must be greater than 0";
  }
  if (entryDate && !/^\d{4}-\d{2}-\d{2}$/.test(entryDate.trim())) {
    errors.entryDate = "Date must be in YYYY-MM-DD format";
  }
  return errors;
}

export function validateExpense({
  title,
  category,
  amount,
  paymentMethod,
  expenseDate,
}) {
  const errors = {};
  if (!title.trim() || title.trim().length < 2 || title.trim().length > 140) {
    errors.title = "Expense title must be 2–140 characters";
  }
  if (!EXPENSE_CATEGORY_OPTIONS.includes(category)) {
    errors.category = "Select a valid category";
  }
  const parsedAmount = Number(amount);
  if (amount === "" || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    errors.amount = "Amount must be greater than 0";
  }
  if (!EXPENSE_PAYMENT_METHOD_OPTIONS.includes(paymentMethod)) {
    errors.paymentMethod = "Select a valid payment method";
  }
  if (expenseDate && !/^\d{4}-\d{2}-\d{2}$/.test(expenseDate.trim())) {
    errors.expenseDate = "Date must be in YYYY-MM-DD format";
  }
  return errors;
}

export function validateJournalEntry({ description, entryDate, lines }) {
  const errors = {};
  if (
    !description.trim() ||
    description.trim().length < 3 ||
    description.trim().length > 240
  ) {
    errors.description = "Description must be 3–240 characters";
  }
  if (entryDate && !/^\d{4}-\d{2}-\d{2}$/.test(entryDate.trim())) {
    errors.entryDate = "Date must be in YYYY-MM-DD format";
  }

  const validLines = (lines || []).filter(
    (line) => Number(line.debit || 0) > 0 || Number(line.credit || 0) > 0,
  );
  if (validLines.length < 2) {
    errors.lines = "Enter at least two non-zero debit and credit lines";
    return errors;
  }

  let totalDebit = 0;
  let totalCredit = 0;
  for (const line of validLines) {
    if (!line.accountCode?.trim() || !line.accountName?.trim()) {
      errors.lines = "Every active line needs an account code and name";
      return errors;
    }
    const debit = Number(line.debit || 0);
    const credit = Number(line.credit || 0);
    if (debit < 0 || credit < 0) {
      errors.lines = "Debit and credit amounts must be 0 or greater";
      return errors;
    }
    totalDebit += debit;
    totalCredit += credit;
  }

  if (totalDebit <= 0 || Math.abs(totalDebit - totalCredit) >= 0.02) {
    errors.lines = "Total debits must equal total credits";
  }

  return errors;
}
