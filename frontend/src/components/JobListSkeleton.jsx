import styles from "./JobListSkeleton.module.css";

export function JobListSkeleton({ count = 4 }) {
  return (
    <div className={styles.grid} aria-busy="true" aria-label="Loading jobs">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className={styles.card}>
          <div className={styles.row}>
            <span className={`${styles.bone} ${styles.pill}`} />
            <span className={`${styles.bone} ${styles.small}`} />
          </div>
          <span className={`${styles.bone} ${styles.title}`} />
          <span className={`${styles.bone} ${styles.line}`} />
          <span className={`${styles.bone} ${styles.lineShort}`} />
          <div className={styles.chips}>
            <span className={`${styles.bone} ${styles.chip}`} />
            <span className={`${styles.bone} ${styles.chip}`} />
            <span className={`${styles.bone} ${styles.chip}`} />
          </div>
          <div className={styles.footer}>
            <span className={`${styles.bone} ${styles.budget}`} />
            <span className={`${styles.bone} ${styles.small}`} />
          </div>
        </div>
      ))}
    </div>
  );
}
