import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import styles from "./NotFoundPage.module.css";

export function NotFoundPage() {
  const { user } = useAuth();

  return (
    <div className={styles.page}>
      <main className={styles.card}>
        <p className={styles.code}>404</p>
        <h1 className={styles.title}>Page not found</h1>
        <p className={styles.message}>
          The page you are looking for does not exist or may have been moved.
        </p>
        <Link to={user ? "/home" : "/login"} className={styles.link}>
          {user ? "Back to Home" : "Go to Login"}
        </Link>
      </main>
    </div>
  );
}
