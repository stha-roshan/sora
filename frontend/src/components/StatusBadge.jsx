import styles from "./StatusBadge.module.css";

const STATUS_META = {
  OPEN: { label: "Open", className: "open" },
  IN_PROGRESS: { label: "In progress", className: "inProgress" },
  COMPLETED: { label: "Completed", className: "completed" },
  CANCELLED: { label: "Cancelled", className: "cancelled" },
};

export function StatusBadge({ status }) {
  const meta = STATUS_META[status] || {
    label: status || "Unknown",
    className: "fallback",
  };

  return (
    <span className={`${styles.badge} ${styles[meta.className]}`}>
      {meta.label}
    </span>
  );
}
