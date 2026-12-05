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

  if (acceptedTerms !== true) {
    return "You must agree to the Terms and Conditions";
  }

  return null;
}

export function validateLogin(body) {
  const { email, password } = body ?? {};
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password
  ) {
    return "Email and password are required";
  }

  if (!EMAIL_REGEX.test(email.trim())) {
    return "Email is not valid";
  }

  return null;
}
