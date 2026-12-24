import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { Button } from "./Button";
import { formatRoleLabel } from "../utils/formatters";
import styles from "./AppHeader.module.css";

export function AppHeader() {
  const { user, setup, logout } = useAuth();
  const navigate = useNavigate();
  const isFreelancer = user?.role === "FREELANCER";
  const isClient = user?.role === "CLIENT";

  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <div className={styles.leftGroup}>
          <Link to="/home" className={styles.brand}>
            <span className={styles.logoMark} aria-hidden="true">
              S
            </span>
            <span className={styles.brandName}>Sora</span>
          </Link>

          {isClient && (
            <nav className={styles.clientNav} aria-label="Client navigation">
              <NavLink
                to="/home"
                end
                className={({ isActive }) =>
                  `${styles.navLink} ${isActive ? styles.navLinkActive : ""}`
                }
              >
                My jobs
              </NavLink>
              <NavLink
                to="/jobs/new"
                className={({ isActive }) =>
                  `${styles.navLink} ${isActive ? styles.navLinkActive : ""}`
                }
              >
                Post a job
              </NavLink>
            </nav>
          )}
        </div>

        <div className={styles.userActions}>
          <div className={styles.userInfo}>
            <span className={styles.userName}>{user?.name}</span>
            <span className={styles.roleBadge}>{formatRoleLabel(user?.role)}</span>
          </div>

          {isFreelancer && (
            <Button variant="secondary" size="sm" onClick={() => navigate("/setup")}>
              {setup?.setupComplete ? "Edit profile" : "Profile setup"}
            </Button>
          )}

          <Button variant="ghost" size="sm" onClick={logout}>
            Logout
          </Button>
        </div>
      </div>
    </header>
  );
}
