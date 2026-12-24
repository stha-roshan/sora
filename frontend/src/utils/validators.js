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

export const JOB_TITLE_MIN = 5;
export const JOB_TITLE_MAX = 120;
export const JOB_DESCRIPTION_MIN = 30;
export const JOB_DESCRIPTION_MAX = 5000;
export const JOB_SKILLS_MIN = 1;
export const JOB_SKILLS_MAX = 10;
export const JOB_BUDGET_MAX = 10000000;

export function getTomorrowDateString() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const year = tomorrow.getFullYear();
  const month = String(tomorrow.getMonth() + 1).padStart(2, "0");
  const day = String(tomorrow.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function validateJobField(field, values) {
  switch (field) {
    case "title": {
      const title = (values.title || "").trim();
      if (!title) return "Title is required";
      if (title.length < JOB_TITLE_MIN) {
        return `Title must be at least ${JOB_TITLE_MIN} characters`;
      }
      if (title.length > JOB_TITLE_MAX) {
        return `Title must be ${JOB_TITLE_MAX} characters or fewer`;
      }
      return "";
    }
    case "description": {
      const description = (values.description || "").trim();
      if (!description) return "Description is required";
      if (description.length < JOB_DESCRIPTION_MIN) {
        return `Description must be at least ${JOB_DESCRIPTION_MIN} characters`;
      }
      if (description.length > JOB_DESCRIPTION_MAX) {
        return `Description must be ${JOB_DESCRIPTION_MAX} characters or fewer`;
      }
      return "";
    }
    case "categoryId": {
      if (!values.categoryId) return "Please select a category";
      return "";
    }
    case "skillIds": {
      const count = Array.isArray(values.skillIds) ? values.skillIds.length : 0;
      if (count < JOB_SKILLS_MIN) return "Select at least one skill";
      if (count > JOB_SKILLS_MAX) {
        return `You can select at most ${JOB_SKILLS_MAX} skills`;
      }
      return "";
    }
    case "budgetType": {
      if (values.budgetType !== "FIXED" && values.budgetType !== "HOURLY") {
        return "Select a budget type";
      }
      return "";
    }
    case "budgetAmount": {
      const raw = values.budgetAmount;
      if (raw === "" || raw === null || raw === undefined) {
        return "Budget amount is required";
      }
      const num = Number(raw);
      if (Number.isNaN(num) || !Number.isFinite(num)) {
        return "Enter a valid number";
      }
      if (num <= 0) {
        return "Budget must be positive";
      }
      if (num > JOB_BUDGET_MAX) {
        return `Budget cannot exceed NPR ${JOB_BUDGET_MAX.toLocaleString()}`;
      }
      return "";
    }
    case "deadline": {
      const deadline = (values.deadline || "").trim();
      if (!deadline) return "";
      const parsed = Date.parse(deadline);
      if (Number.isNaN(parsed)) return "Invalid deadline date";
      if (deadline < getTomorrowDateString() || parsed <= Date.now()) {
        return "Deadline must be in the future";
      }
      return "";
    }
    default:
      return "";
  }
}

export function validateJobForm(values) {
  const fields = [
    "title",
    "description",
    "categoryId",
    "skillIds",
    "budgetType",
    "budgetAmount",
    "deadline",
  ];
  const errors = {};
  for (const field of fields) {
    const msg = validateJobField(field, values);
    if (msg) errors[field] = msg;
  }
  return errors;
}
