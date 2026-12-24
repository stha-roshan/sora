const MISSING_LABELS = {
  bio: "Short bio",
  category: "Primary category",
  hourlyRate: "Hourly rate (NPR)",
  skills: "Skills",
};

export function formatMissingItems(missing = []) {
  if (!Array.isArray(missing)) return [];
  return missing.map((key) => MISSING_LABELS[key] || key);
}

export function formatRoleLabel(role) {
  if (role === "FREELANCER") return "Freelancer";
  if (role === "CLIENT") return "Client";
  if (role === "ADMIN") return "Admin";
  return role || "Member";
}

export function formatBudget(budgetType, amount) {
  const numeric = Number(amount);
  const formatted = Number.isFinite(numeric)
    ? new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(numeric)
    : "0";

  if (budgetType === "HOURLY") {
    return `NPR ${formatted} / hr`;
  }
  return `NPR ${formatted}`;
}

export function formatShortDate(dateValue) {
  if (!dateValue) return "";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function formatDeadline(deadline) {
  if (!deadline) return "No deadline";

  const target = new Date(deadline);
  if (Number.isNaN(target.getTime())) return "No deadline";

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfTarget = new Date(
    target.getFullYear(),
    target.getMonth(),
    target.getDate()
  );
  const diffDays = Math.round((startOfTarget - startOfToday) / 86400000);

  if (diffDays === 0) return "Due today";
  if (diffDays === 1) return "Due in 1 day";
  if (diffDays > 1 && diffDays <= 14) return `Due in ${diffDays} days`;

  return formatShortDate(deadline);
}

export function timeAgo(dateValue) {
  if (!dateValue) return "";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return "Just now";

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `${diffMinutes} ${diffMinutes === 1 ? "min" : "mins"} ago`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours} ${diffHours === 1 ? "hour" : "hours"} ago`;
  }

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) {
    return `${diffDays} ${diffDays === 1 ? "day" : "days"} ago`;
  }

  return formatShortDate(dateValue);
}

export function truncateText(text, maxLength = 120) {
  if (!text) return "";
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength).trimEnd()}...`;
}
