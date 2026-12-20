import styles from "./AuthLayout.module.css";

export function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className={styles.page}>
      <header className={styles.brand}>
        <span className={styles.logoMark} aria-hidden="true">
          S
        </span>
        <span className={styles.brandName}>Sora</span>
      </header>

      <main className={styles.card}>
        <div className={styles.header}>
          <h1 className={styles.title}>{title}</h1>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </div>

        {children}

        {footer && <div className={styles.footer}>{footer}</div>}
      </main>
    </div>
  );
}
