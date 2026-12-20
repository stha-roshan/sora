import styles from "./Spinner.module.css";

export function Spinner({ size = "md", label = "Loading...", inline = false }) {
  return (
    <span
      className={`${styles.wrapper} ${inline ? styles.inline : ""}`}
      role="status"
      aria-live="polite"
    >
      <span className={`${styles.spinner} ${styles[size]}`} aria-hidden="true" />
      <span className={styles.srOnly}>{label}</span>
    </span>
  );
}

export function PageLoader({ message = "Restoring your session..." }) {
  return (
    <div className={styles.pageLoader}>
      <Spinner size="lg" label={message} />
      <p className={styles.message}>{message}</p>
    </div>
  );
}
