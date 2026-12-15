const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;

export const BUSINESS_TYPES = [
  "Retail Shop",
  "Wholesale",
  "Pharmacy",
  "Service Business",
  "Other",
];

export function validateRegister(body) {
  const {
    name,
    businessName,
    businessType,
    email,
    phone,
    password,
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

  if (name.trim().length < 2) {
    return "Full name must be at least 2 characters";
  }

  if (businessName.trim().length < 2) {
    return "Business or store name must be at least 2 characters";
  }

  if (!BUSINESS_TYPES.includes(businessType.trim())) {
    return "Please select a valid business type";
  }

  if (!EMAIL_REGEX.test(email.trim())) {
    return "Email is not valid";
  }

  const digits = phone.replace(/\D/g, "");
  if (!PHONE_REGEX.test(phone.trim()) || digits.length < 7 || digits.length > 15) {
    return "Enter a valid phone number";
  }

  if (password.length < 8) {
    return "Password must be at least 8 characters";
  }

  if (password.length > 72) {
    return "Password must be at most 72 characters";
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
