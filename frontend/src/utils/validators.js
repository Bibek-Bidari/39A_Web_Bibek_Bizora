const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;

export const BUSINESS_TYPE_OPTIONS = [
  "Retail Shop",
  "Wholesale",
  "Pharmacy",
  "Service Business",
  "Other",
];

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

  if (name.trim().length < 2) {
    errors.name = "Full name must be at least 2 characters";
  }

  if (businessName.trim().length < 2) {
    errors.businessName = "Business or store name must be at least 2 characters";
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
  } else if (!PHONE_REGEX.test(phone.trim()) || digits.length < 7 || digits.length > 15) {
    errors.phone = "Enter a valid phone number (7–15 digits)";
  }

  if (password.length < 8) {
    errors.password = "Password must be at least 8 characters";
  } else if (password.length > 72) {
    errors.password = "Password must be at most 72 characters";
  }

  if (confirmPassword !== password) {
    errors.confirmPassword = "Passwords do not match";
  }

  if (!acceptedTerms) {
    errors.acceptedTerms = "You must agree to the Terms and Conditions";
  }

  return errors;
}
