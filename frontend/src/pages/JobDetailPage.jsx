import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { getJobById } from "../api/jobs";
import { AppHeader } from "../components/AppHeader";
import { Alert } from "../components/Alert";
import { Button } from "../components/Button";
import { Chip } from "../components/Chip";
import { Modal } from "../components/Modal";
import { Spinner } from "../components/Spinner";
import { StatusBadge } from "../components/StatusBadge";
import { parseApiError } from "../utils/errors";
import {
  formatBudget,
  formatDeadline,
  formatMissingItems,
  formatShortDate,
  timeAgo,
} from "../utils/formatters";
import styles from "./JobDetailPage.module.css";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function JobDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, setup } = useAuth();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const [showCreatedBanner, setShowCreatedBanner] = useState(() =>
    Boolean(location.state?.justCreated)
  );
  const [setupModalOpen, setSetupModalOpen] = useState(false);
  const [showComingSoon, setShowComingSoon] = useState(false);

  const backHref = `/home${location.state?.fromSearch || ""}`;
  const isValidJobId = Boolean(id && UUID_REGEX.test(id));

  // Clear one-time justCreated flag from history state so refresh/back never replays it
  useEffect(() => {
    if (!location.state?.justCreated) return;
    const nextState = { ...location.state };
    delete nextState.justCreated;
    navigate(`${location.pathname}${location.search}`, {
      replace: true,
      state: Object.keys(nextState).length > 0 ? nextState : null,
    });
  }, [location.pathname, location.search, location.state, navigate]);

  useEffect(() => {
    if (!isValidJobId) {
      return undefined;
    }

    const controller = new AbortController();

    async function fetchJob() {
      setLoading(true);
      setNotFound(false);
      setErrorMessage("");

      try {
        const data = await getJobById(id, { signal: controller.signal });
        setJob(data);
        setLoading(false);
      } catch (error) {
        if (error?.name === "CanceledError" || error?.code === "ERR_CANCELED") {
          return;
        }

        const parsed = parseApiError(error, "Unable to load job details.");
        if (parsed.status === 404 || parsed.status === 400) {
          setNotFound(true);
        } else {
          setErrorMessage(parsed.message);
        }
        setLoading(false);
      }
    }

    fetchJob();

    return () => {
      controller.abort();
    };
  }, [id, isValidJobId, retryCount]);

  const isFreelancer = user?.role === "FREELANCER";
  const isOwnerClient =
    user?.role === "CLIENT" && Boolean(job?.client?.id) && job.client.id === user.id;
  const isOpen = job?.status === "OPEN";
  const isSetupComplete = Boolean(setup?.setupComplete);
  const missingLabels = formatMissingItems(setup?.missing || []);

  function handleApplyClick() {
    if (!isOpen || !isFreelancer) return;

    if (!isSetupComplete) {
      setSetupModalOpen(true);
      return;
    }

    setShowComingSoon(true);
  }

  return (
    <div className={styles.page}>
      <AppHeader />

      <main className={styles.main}>
        <div>
          <Link to={backHref} className={styles.backLink}>
            ← Back to jobs
          </Link>
        </div>

        {showCreatedBanner && (
          <Alert
            variant="success"
            title="Job posted successfully"
            onDismiss={() => setShowCreatedBanner(false)}
          >
            Your job is now live and visible to freelancers on Sora.
          </Alert>
        )}

        {isValidJobId && loading ? (
          <div className={styles.stateCard}>
            <Spinner size="lg" label="Loading job details" />
            <p className={styles.stateText}>Loading job details...</p>
          </div>
        ) : !isValidJobId || notFound ? (
          <section className={styles.stateCard}>
            <h1 className={styles.stateTitle}>Job not found</h1>
            <p className={styles.stateText}>
              This job does not exist or was removed.
            </p>
            <Button variant="secondary" onClick={() => navigate(backHref)}>
              Back to jobs
            </Button>
          </section>
        ) : errorMessage ? (
          <Alert
            variant="error"
            title="Could not load job details"
            actions={
              <Button size="sm" onClick={() => setRetryCount((prev) => prev + 1)}>
                Retry
              </Button>
            }
          >
            {errorMessage}
          </Alert>
        ) : job ? (
          <article className={styles.detailCard}>
            <header className={styles.detailHeader}>
              <div className={styles.badges}>
                {job.category?.name && (
                  <span className={styles.categoryBadge}>{job.category.name}</span>
                )}
                <StatusBadge status={job.status} />
                {isOwnerClient && (
                  <span className={styles.ownerBadge}>This is your job</span>
                )}
              </div>

              <h1 className={styles.title}>{job.title}</h1>

              <p className={styles.metaLine}>
                Posted by <strong>{job.client?.name || "Client"}</strong> ·{" "}
                {formatShortDate(job.createdAt)} ({timeAgo(job.createdAt)})
              </p>
            </header>

            <section className={styles.factsGrid} aria-label="Job summary">
              <div className={styles.factItem}>
                <span className={styles.factLabel}>Budget</span>
                <span className={styles.factValue}>
                  {formatBudget(job.budgetType, job.budgetAmount)}
                </span>
                <span className={styles.factHint}>
                  {job.budgetType === "HOURLY" ? "Hourly rate" : "Fixed price"}
                </span>
              </div>

              <div className={styles.factItem}>
                <span className={styles.factLabel}>Deadline</span>
                <span className={styles.factValue}>
                  {formatDeadline(job.deadline)}
                </span>
                {job.deadline && (
                  <span className={styles.factHint}>
                    {formatShortDate(job.deadline)}
                  </span>
                )}
              </div>

              <div className={styles.factItem}>
                <span className={styles.factLabel}>Client</span>
                <span className={styles.factValue}>
                  {job.client?.name || "Client"}
                </span>
              </div>
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>Job description</h2>
              <p className={styles.description}>{job.description}</p>
            </section>

            {Array.isArray(job.skills) && job.skills.length > 0 && (
              <section className={styles.section}>
                <h2 className={styles.sectionTitle}>Required skills</h2>
                <div className={styles.skillsList}>
                  {job.skills.map((skill) => (
                    <Chip key={skill.id} label={skill.name} />
                  ))}
                </div>
              </section>
            )}

            {isFreelancer && (
              <section className={styles.applySection}>
                {!isOpen ? (
                  <div className={styles.applyRow}>
                    <Button disabled>Apply</Button>
                    <p className={styles.closedNote}>
                      This job is no longer open.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className={styles.applyRow}>
                      <Button onClick={handleApplyClick}>Apply for this job</Button>
                    </div>

                    {showComingSoon && (
                      <Alert variant="info">
                        Applying to jobs is coming soon.
                      </Alert>
                    )}
                  </>
                )}
              </section>
            )}
          </article>
        ) : null}
      </main>

      <Modal
        isOpen={setupModalOpen}
        onClose={() => setSetupModalOpen(false)}
        title="Complete your account setup to apply"
        footer={
          <>
            <Button variant="ghost" onClick={() => setSetupModalOpen(false)}>
              Not now
            </Button>
            <Button onClick={() => navigate("/setup")}>Complete setup</Button>
          </>
        }
      >
        <p>
          Clients review your freelancer profile before considering proposals. Please
          finish setting up your account before applying.
        </p>
        {missingLabels.length > 0 && (
          <ul className={styles.missingList}>
            {missingLabels.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </Modal>
    </div>
  );
}
