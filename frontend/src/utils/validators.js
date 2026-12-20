const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[0-9]{7,15}$/;

export const BIO_MIN_LENGTH = 20;
export const BIO_MAX_LENGTH = 1000;
export const HOURLY_RATE_MAX = 100000;
export const MAX_SKILLS = 15;

export function validateRegisterForm(values) {
  const errors = {};
  const name = (values.name || "").trim();
  const email = (values.email || "").trim();
  const phone = (values.phone || "").trim();
  const password = values.password || "";
  const address = (values.address || "").trim();

  if (!name) {
    errors.name = "Full name is required";
  } else if (name.length < 2) {
    errors.name = "Name must be at least 2 characters";
  } else if (name.length > 100) {
    errors.name = "Name must be 100 characters or fewer";
  }

  if (!email) {
    errors.email = "Email is required";
  } else if (!EMAIL_REGEX.test(email)) {
    errors.email = "Enter a valid email address";
  }

  if (!phone) {
    errors.phone = "Phone number is required";
  } else if (!PHONE_REGEX.test(phone)) {
    errors.phone = "Phone must be 7 to 15 digits (optional leading +)";
  }

  if (!password) {
    errors.password = "Password is required";
  } else if (password.length < 8) {
    errors.password = "Password must be at least 8 characters";
  } else if (password.length > 72) {
    errors.password = "Password must be 72 characters or fewer";
  }

  if (address.length > 255) {
    errors.address = "Address must be 255 characters or fewer";
  }

  if (values.role !== "CLIENT" && values.role !== "FREELANCER") {
    errors.role = "Please select an account type";
  }

  return errors;
}

export function validateLoginForm(values) {
  const errors = {};
  const email = (values.email || "").trim();
  const password = values.password || "";

  if (!email) {
    errors.email = "Email is required";
  } else if (!EMAIL_REGEX.test(email)) {
    errors.email = "Enter a valid email address";
  }

  if (!password) {
    errors.password = "Password is required";
  }

  return errors;
}

export function validateBio(bioValue) {
  const trimmed = (bioValue || "").trim();
  if (!trimmed) {
    return "Bio is required";
  }
  if (trimmed.length < BIO_MIN_LENGTH) {
    return `Bio must be at least ${BIO_MIN_LENGTH} characters`;
  }
  if (trimmed.length > BIO_MAX_LENGTH) {
    return `Bio must be ${BIO_MAX_LENGTH} characters or fewer`;
  }
  return "";
}

export function validateHourlyRate(rateValue) {
  if (rateValue === "" || rateValue === null || rateValue === undefined) {
    return "Hourly rate is required";
  }
  const num = Number(rateValue);
  if (Number.isNaN(num) || !Number.isFinite(num)) {
    return "Enter a valid number";
  }
  if (num <= 0) {
    return "Hourly rate must be greater than 0";
  }
  if (num > HOURLY_RATE_MAX) {
    return `Hourly rate cannot exceed NPR ${HOURLY_RATE_MAX.toLocaleString()}`;
  }
  return "";
}
