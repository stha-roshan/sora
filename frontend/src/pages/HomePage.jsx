import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { Alert } from "../components/Alert";
import { Button } from "../components/Button";
import { formatMissingItems, formatRoleLabel } from "../utils/formatters";
import styles from "./HomePage.module.css";

export function HomePage() {
  const { user, setup, logout } = useAuth();
  const navigate = useNavigate();
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const isFreelancer = user?.role === "FREELANCER";
  const isClient = user?.role === "CLIENT";
  const isAdmin = user?.role === "ADMIN";

  const showSetupBanner =
    isFreelancer && setup && setup.setupComplete === false && !bannerDismissed;
  const missingLabels = formatMissingItems(setup?.missing || []);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.brand}>
            <span className={styles.logoMark} aria-hidden="true">
              S
            </span>
            <span className={styles.brandName}>Sora</span>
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

      <main className={styles.main}>
        {showSetupBanner && (
          <Alert
            variant="warning"
            title="Complete your profile to apply for jobs and get matched"
            onDismiss={() => setBannerDismissed(true)}
            actions={
              <Button size="sm" onClick={() => navigate("/setup")}>
                Complete profile setup
              </Button>
            }
          >
            {missingLabels.length > 0
              ? `Missing items: ${missingLabels.join(", ")}.`
              : "Finish adding your category, skills, bio, and hourly rate."}
          </Alert>
        )}

        <section className={styles.welcomeCard}>
          <h1 className={styles.title}>Welcome to Sora, {user?.name}</h1>
          <p className={styles.subtitle}>
            Signed in as <strong>{formatRoleLabel(user?.role)}</strong> ({user?.email}).
          </p>
        </section>

        {isFreelancer && (
          <section className={styles.placeholderGrid}>
            <article className={styles.placeholderCard}>
              <h2 className={styles.cardTitle}>Available Jobs</h2>
              <p className={styles.cardBody}>
                Jobs will appear here soon. Once clients start posting projects, you will be
                able to browse openings and send proposals right from this page.
              </p>
            </article>

            <article className={styles.placeholderCard}>
              <h2 className={styles.cardTitle}>Freelancer Profile</h2>
              <p className={styles.cardBody}>
                {setup?.setupComplete
                  ? "Your freelancer profile is complete and ready for upcoming job matches."
                  : "Your profile is partially set up. Add your remaining details anytime."}
              </p>
              <div className={styles.cardAction}>
                <Button variant="secondary" size="sm" onClick={() => navigate("/setup")}>
                  {setup?.setupComplete ? "Update profile" : "Continue setup"}
                </Button>
              </div>
            </article>
          </section>
        )}

        {isClient && (
          <section className={styles.placeholderGrid}>
            <article className={styles.placeholderCard}>
              <h2 className={styles.cardTitle}>Your Job Posts</h2>
              <p className={styles.cardBody}>
                Posting jobs is coming soon. You will be able to publish project briefs,
                review freelancer proposals, and manage contracts here.
              </p>
            </article>
          </section>
        )}

        {isAdmin && (
          <section className={styles.placeholderGrid}>
            <article className={styles.placeholderCard}>
              <h2 className={styles.cardTitle}>Admin Workspace</h2>
              <p className={styles.cardBody}>Admin dashboard coming soon.</p>
            </article>
          </section>
        )}
      </main>
    </div>
  );
}
