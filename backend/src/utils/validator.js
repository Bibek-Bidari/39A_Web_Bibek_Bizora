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

export const INVOICE_PAYMENT_MODES = ["Cash", "Fonepay", "Card", "Khata / Due"];
export const INVOICE_PAYMENT_STATUSES = ["Paid", "Partial", "Unpaid"];
export const PURCHASE_PAYMENT_STATUSES = ["Paid", "Partial", "Unpaid"];

export function parseBooleanField(value, defaultValue = false) {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true") return true;
    if (normalized === "false") return false;
  }
  return defaultValue;
}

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

  if (acceptedTerms !== true && acceptedTerms !== "true") {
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

export function validateForgot(body) {
  const { email } = body ?? {};
  if (typeof email !== "string" || !EMAIL_REGEX.test(email.trim())) {
    return "Enter a valid email address";
  }
  return null;
}

export function validateReset(body) {
  const { token, password, confirmPassword } = body ?? {};
  if (typeof token !== "string" || !/^[0-9a-f]{64}$/.test(token)) {
    return "Reset link is invalid or has expired";
  }
  const passwordErr = validatePasswordStrength(password);
  if (passwordErr) return passwordErr;
  if (confirmPassword !== undefined && confirmPassword !== password) {
    return "Passwords do not match";
  }
  return null;
}

export function validateProfileUpdate(body) {
  const { name, phone, designation } = body ?? {};
  if (typeof name !== "string" || typeof phone !== "string") {
    return "Name and phone number are required";
  }
  if (name.trim().length < 2 || name.trim().length > 100) {
    return "Full name must be between 2 and 100 characters";
  }
  const digits = phone.replace(/\D/g, "");
  if (!PHONE_REGEX.test(phone.trim()) || digits.length < 7 || digits.length > 15) {
    return "Enter a valid phone number";
  }
  if (designation !== undefined && String(designation).trim().length > 80) {
    return "Designation must be at most 80 characters";
  }
  return null;
}

export function validatePasswordChange(body) {
  const { currentPassword, newPassword, confirmPassword } = body ?? {};
  if (typeof currentPassword !== "string" || !currentPassword) {
    return "Current password is required";
  }
  const passwordErr = validatePasswordStrength(newPassword);
  if (passwordErr) return passwordErr;
  if (confirmPassword !== undefined && confirmPassword !== newPassword) {
    return "New passwords do not match";
  }
  return null;
}

export function validateInvoiceCreate(body) {
  const { customerName, paymentMode, items, discount, amountPaid } = body ?? {};
  if (typeof customerName !== "string" || customerName.trim().length < 2) {
    return "Customer name is required";
  }
  if (!INVOICE_PAYMENT_MODES.includes(String(paymentMode || "").trim())) {
    return "Select a valid payment mode";
  }
  if (!Array.isArray(items) || items.length === 0) {
    return "Add at least one product item to create an invoice";
  }
  for (const item of items) {
    const qty = Number(item?.qty);
    const unitPrice = Number(item?.unitPrice);
    if (!item?.productName || String(item.productName).trim().length < 1) {
      return "Each invoice item must have a product name";
    }
    if (!Number.isInteger(qty) || qty < 1) {
      return "Item quantity must be at least 1";
    }
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      return "Item unit price must be 0 or greater";
    }
  }
  const parsedDiscount = Number(discount ?? 0);
  if (!Number.isFinite(parsedDiscount) || parsedDiscount < 0) {
    return "Discount must be 0 or greater";
  }
  const parsedPaid = Number(amountPaid ?? 0);
  if (!Number.isFinite(parsedPaid) || parsedPaid < 0) {
    return "Amount paid must be 0 or greater";
  }
  return null;
}

export function validateInvoicePaymentUpdate(body) {
  const { paymentStatus, amountPaid } = body ?? {};
  if (
    paymentStatus !== undefined &&
    !INVOICE_PAYMENT_STATUSES.includes(String(paymentStatus).trim())
  ) {
    return "Payment status must be Paid, Partial, or Unpaid";
  }
  if (amountPaid !== undefined) {
    const parsed = Number(amountPaid);
    if (!Number.isFinite(parsed) || parsed < 0) {
      return "Amount paid must be 0 or greater";
    }
  }
  return null;
}

export function validatePurchase(body) {
  const { billNumber, supplierName, itemCount, totalAmount, paidAmount, paymentStatus, purchaseDate } =
    body ?? {};

  if (typeof billNumber !== "string" || billNumber.trim().length < 2 || billNumber.trim().length > 60) {
    return "Bill number must be between 2 and 60 characters";
  }
  if (typeof supplierName !== "string" || supplierName.trim().length < 2 || supplierName.trim().length > 120) {
    return "Supplier name must be between 2 and 120 characters";
  }
  const parsedItems = Number(itemCount ?? 1);
  if (!Number.isInteger(parsedItems) || parsedItems < 1) {
    return "Item count must be a whole number of at least 1";
  }
  const parsedTotal = Number(totalAmount);
  if (!Number.isFinite(parsedTotal) || parsedTotal <= 0) {
    return "Total amount must be greater than 0";
  }
  const parsedPaid = Number(paidAmount ?? 0);
  if (!Number.isFinite(parsedPaid) || parsedPaid < 0 || parsedPaid > parsedTotal) {
    return "Paid amount must be between 0 and total amount";
  }
  if (paymentStatus && !PURCHASE_PAYMENT_STATUSES.includes(String(paymentStatus).trim())) {
    return "Payment status must be Paid, Partial, or Unpaid";
  }
  if (purchaseDate && !/^\d{4}-\d{2}-\d{2}$/.test(String(purchaseDate).trim())) {
    return "Purchase date must be in YYYY-MM-DD format";
  }
  return null;
}

export function validateStockAdjustment(body) {
  const stockQty = Number(body?.stockQty);
  const reorderLevel =
    body?.reorderLevel !== undefined ? Number(body.reorderLevel) : undefined;

  if (!Number.isInteger(stockQty) || stockQty < 0) {
    return "Stock quantity must be a whole number (0 or greater)";
  }
  if (reorderLevel !== undefined && (!Number.isInteger(reorderLevel) || reorderLevel < 0)) {
    return "Reorder level must be a whole number (0 or greater)";
  }
  return null;
}

export function validateSupplier(body) {
  const {
    name,
    contactPerson,
    phone,
    email,
    address,
    vatPanNumber,
    openingBalance,
    notes,
  } = body ?? {};

  if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 120) {
    return "Supplier name must be between 2 and 120 characters";
  }

  if (typeof phone !== "string") {
    return "Supplier phone number is required";
  }
  const phoneDigits = phone.replace(/\D/g, "");
  if (!PHONE_REGEX.test(phone.trim()) || phoneDigits.length < 7 || phoneDigits.length > 15) {
    return "Enter a valid supplier phone number";
  }

  if (contactPerson !== undefined && String(contactPerson).trim().length > 100) {
    return "Contact person name must be at most 100 characters";
  }

  if (email !== undefined && String(email).trim() !== "") {
    if (!EMAIL_REGEX.test(String(email).trim())) {
      return "Supplier email is not valid";
    }
  }

  if (address !== undefined && String(address).trim().length > 200) {
    return "Address must be at most 200 characters";
  }

  if (vatPanNumber !== undefined && String(vatPanNumber).trim() !== "") {
    const panDigits = String(vatPanNumber).replace(/\D/g, "");
    if (panDigits.length !== 9) {
      return "PAN / VAT number must be 9 digits";
    }
  }

  if (openingBalance !== undefined && openingBalance !== "") {
    const parsedBalance = Number(openingBalance);
    if (!Number.isFinite(parsedBalance) || parsedBalance < 0) {
      return "Opening balance must be 0 or greater";
    }
  }

  if (notes !== undefined && String(notes).trim().length > 1000) {
    return "Notes must be at most 1000 characters";
  }

  return null;
}

const KHATA_ENTRY_TYPES = ["credit", "payment"];
const KHATA_PAYMENT_METHODS = [
  "Cash",
  "Fonepay",
  "Bank Transfer",
  "Card",
  "Adjustment",
];

export function validateCustomer(body) {
  const { name, phone, email, address, creditLimit, openingBalance, notes } =
    body ?? {};

  if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 120) {
    return "Customer name must be between 2 and 120 characters";
  }

  if (typeof phone !== "string") {
    return "Customer phone number is required";
  }
  const phoneDigits = phone.replace(/\D/g, "");
  if (!PHONE_REGEX.test(phone.trim()) || phoneDigits.length < 7 || phoneDigits.length > 15) {
    return "Enter a valid customer phone number";
  }

  if (email !== undefined && String(email).trim() !== "") {
    if (!EMAIL_REGEX.test(String(email).trim())) {
      return "Customer email is not valid";
    }
  }

  if (address !== undefined && String(address).trim().length > 200) {
    return "Address must be at most 200 characters";
  }

  if (creditLimit !== undefined && creditLimit !== "") {
    const parsedLimit = Number(creditLimit);
    if (!Number.isFinite(parsedLimit) || parsedLimit < 0) {
      return "Credit limit must be 0 or greater";
    }
  }

  if (openingBalance !== undefined && openingBalance !== "") {
    const parsedBalance = Number(openingBalance);
    if (!Number.isFinite(parsedBalance) || parsedBalance < 0) {
      return "Opening balance must be 0 or greater";
    }
  }

  if (notes !== undefined && String(notes).trim().length > 1000) {
    return "Notes must be at most 1000 characters";
  }

  return null;
}

export function validateKhataEntry(body) {
  const { entryType, amount, paymentMethod, referenceNo, entryDate, notes } =
    body ?? {};

  if (!KHATA_ENTRY_TYPES.includes(String(entryType || "").trim())) {
    return "Entry type must be credit or payment";
  }

  const parsedAmount = Number(amount);
  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    return "Amount must be greater than 0";
  }

  if (
    paymentMethod !== undefined &&
    paymentMethod !== "" &&
    !KHATA_PAYMENT_METHODS.includes(String(paymentMethod).trim())
  ) {
    return "Select a valid payment method";
  }

  if (referenceNo !== undefined && String(referenceNo).trim().length > 80) {
    return "Reference number must be at most 80 characters";
  }

  if (entryDate && !/^\d{4}-\d{2}-\d{2}$/.test(String(entryDate).trim())) {
    return "Entry date must be in YYYY-MM-DD format";
  }

  if (notes !== undefined && String(notes).trim().length > 500) {
    return "Notes must be at most 500 characters";
  }

  return null;
}

const EXPENSE_CATEGORIES = [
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

const EXPENSE_PAYMENT_METHODS = [
  "Cash",
  "Fonepay",
  "Bank Transfer",
  "Card",
  "Petty Cash",
];

const ACCOUNT_TYPES = ["Asset", "Liability", "Equity", "Revenue", "Expense"];

export function validateExpense(body) {
  const {
    title,
    category,
    amount,
    paymentMethod,
    vendorName,
    referenceNo,
    expenseDate,
    notes,
  } = body ?? {};

  if (typeof title !== "string" || title.trim().length < 2 || title.trim().length > 140) {
    return "Expense title must be between 2 and 140 characters";
  }

  if (
    category !== undefined &&
    category !== "" &&
    !EXPENSE_CATEGORIES.includes(String(category).trim())
  ) {
    return "Select a valid expense category";
  }

  const parsedAmount = Number(amount);
  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    return "Expense amount must be greater than 0";
  }

  if (
    paymentMethod !== undefined &&
    paymentMethod !== "" &&
    !EXPENSE_PAYMENT_METHODS.includes(String(paymentMethod).trim())
  ) {
    return "Select a valid expense payment method";
  }

  if (vendorName !== undefined && String(vendorName).trim().length > 120) {
    return "Vendor or payee name must be at most 120 characters";
  }

  if (referenceNo !== undefined && String(referenceNo).trim().length > 80) {
    return "Reference number must be at most 80 characters";
  }

  if (expenseDate && !/^\d{4}-\d{2}-\d{2}$/.test(String(expenseDate).trim())) {
    return "Expense date must be in YYYY-MM-DD format";
  }

  if (notes !== undefined && String(notes).trim().length > 1000) {
    return "Notes must be at most 1000 characters";
  }

  return null;
}

export function validateJournalEntry(body) {
  const { description, entryDate, lines } = body ?? {};

  if (
    typeof description !== "string" ||
    description.trim().length < 3 ||
    description.trim().length > 240
  ) {
    return "Journal description must be between 3 and 240 characters";
  }

  if (entryDate && !/^\d{4}-\d{2}-\d{2}$/.test(String(entryDate).trim())) {
    return "Entry date must be in YYYY-MM-DD format";
  }

  if (!Array.isArray(lines) || lines.length < 2) {
    return "At least two ledger lines are required";
  }

  let totalDebit = 0;
  let totalCredit = 0;
  for (const line of lines) {
    if (
      typeof line?.accountCode !== "string" ||
      !line.accountCode.trim() ||
      typeof line?.accountName !== "string" ||
      !line.accountName.trim()
    ) {
      return "Each journal line requires accountCode and accountName";
    }
    if (!ACCOUNT_TYPES.includes(String(line?.accountType || "").trim())) {
      return "Invalid accountType on journal line";
    }
    const debit = Number(line?.debit ?? 0);
    const credit = Number(line?.credit ?? 0);
    if (!Number.isFinite(debit) || debit < 0 || !Number.isFinite(credit) || credit < 0) {
      return "Debit and credit amounts must be 0 or greater";
    }
    if (debit === 0 && credit === 0) {
      return "Each journal line must have a non-zero debit or credit amount";
    }
    totalDebit += debit;
    totalCredit += credit;
  }

  if (totalDebit <= 0 || Math.abs(totalDebit - totalCredit) >= 0.02) {
    return "Total debits must equal total credits";
  }

  return null;
}
