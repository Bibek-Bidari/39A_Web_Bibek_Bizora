const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;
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
