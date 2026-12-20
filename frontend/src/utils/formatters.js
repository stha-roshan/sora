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
