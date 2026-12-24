import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { getMyJobs } from "../api/jobs";
import { Alert } from "./Alert";
import { Button } from "./Button";
import { Chip } from "./Chip";
import { JobListSkeleton } from "./JobListSkeleton";
import { StatusBadge } from "./StatusBadge";
import { formatBudget, formatDeadline, timeAgo } from "../utils/formatters";
import styles from "./ClientDashboard.module.css";

const STATUS_TABS = [
  { value: "", label: "All", emptyTitle: "Post your first job to start receiving proposals" },
  { value: "OPEN", label: "Open", emptyTitle: "No open jobs" },
  { value: "IN_PROGRESS", label: "In progress", emptyTitle: "No in-progress jobs" },
  { value: "COMPLETED", label: "Completed", emptyTitle: "No completed jobs" },
  { value: "CANCELLED", label: "Cancelled", emptyTitle: "No cancelled jobs" },
];

const VALID_STATUSES = new Set(["OPEN", "IN_PROGRESS", "COMPLETED", "CANCELLED"]);
const JOBS_PER_PAGE = 10;

function parsePageParam(rawPage) {
  const num = Number.parseInt(rawPage || "1", 10);
  return Number.isFinite(num) && num >= 1 ? num : 1;
}

export function ClientDashboard() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const page = parsePageParam(searchParams.get("page"));
  const rawStatus = (searchParams.get("status") || "").trim();
  const status = VALID_STATUSES.has(rawStatus) ? rawStatus : "";

  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: JOBS_PER_PAGE,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const listTopRef = useRef(null);
  const requestSeqRef = useRef(0);

  const updateUrlParams = useCallback(
    (updates, { replace = false } = {}) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);

          for (const [key, val] of Object.entries(updates)) {
            if (
              val === undefined ||
              val === null ||
              val === "" ||
              (key === "page" && Number(val) <= 1)
            ) {
              next.delete(key);
            } else {
              next.set(key, String(val));
            }
          }

          return next;
        },
        { replace }
      );
    },
    [setSearchParams]
  );

  useEffect(() => {
    const controller = new AbortController();
    const requestSeq = ++requestSeqRef.current;

    async function fetchMyJobs() {
      setLoading(true);
      setErrorMessage("");

      try {
        const data = await getMyJobs(
          {
            page,
            limit: JOBS_PER_PAGE,
            status,
          },
          { signal: controller.signal }
        );

        if (requestSeq !== requestSeqRef.current) return;

        const nextItems = Array.isArray(data?.items) ? data.items : [];
        const nextPagination = data?.pagination || {
          page,
          limit: JOBS_PER_PAGE,
          total: nextItems.length,
          totalPages: nextItems.length > 0 ? 1 : 0,
        };

        if (page > 1 && page > nextPagination.totalPages) {
          updateUrlParams({ page: 1 }, { replace: true });
          return;
        }

        setJobs(nextItems);
        setPagination(nextPagination);
        setLoading(false);
      } catch (error) {
        if (error?.name === "CanceledError" || error?.code === "ERR_CANCELED") {
          return;
        }
        if (requestSeq !== requestSeqRef.current) return;

        setErrorMessage(
          error?.response?.data?.message || "Unable to load your jobs right now."
        );
        setLoading(false);
      }
    }

    fetchMyJobs();

    return () => {
      controller.abort();
    };
  }, [page, status, retryCount, updateUrlParams]);

  function handleTabChange(nextStatus) {
    updateUrlParams({ status: nextStatus, page: 1 });
  }

  function handlePageChange(nextPage) {
    updateUrlParams({ page: nextPage });
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const currentTab = STATUS_TABS.find((t) => t.value === status) || STATUS_TABS[0];
  const currentQueryString = searchParams.toString();
  const fromSearch = currentQueryString ? `?${currentQueryString}` : "";

  return (
    <div className={styles.dashboard}>
      <section className={styles.attentionCard}>
        <div>
          <h2 className={styles.attentionTitle}>Needs your attention</h2>
          <p className={styles.attentionBody}>
            Proposals you receive will appear here soon.
          </p>
        </div>
      </section>

      <section ref={listTopRef} className={styles.jobsSection}>
        <div className={styles.headerRow}>
          <div>
            <h1 className={styles.title}>My jobs</h1>
            {!loading && !errorMessage && (
              <p className={styles.countText}>
                Showing {pagination.total} {pagination.total === 1 ? "job" : "jobs"}
              </p>
            )}
          </div>

          <Button onClick={() => navigate("/jobs/new")}>Post a job</Button>
        </div>

        <div className={styles.tabs} role="tablist" aria-label="Filter jobs by status">
          {STATUS_TABS.map((tab) => {
            const active = status === tab.value;
            return (
              <button
                key={tab.label}
                type="button"
                role="tab"
                aria-selected={active}
                className={`${styles.tab} ${active ? styles.tabActive : ""}`}
                onClick={() => handleTabChange(tab.value)}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <JobListSkeleton count={4} />
        ) : errorMessage ? (
          <Alert
            variant="error"
            title="Could not load your jobs"
            actions={
              <Button size="sm" onClick={() => setRetryCount((prev) => prev + 1)}>
                Retry
              </Button>
            }
          >
            {errorMessage}
          </Alert>
        ) : jobs.length === 0 ? (
          <div className={styles.emptyState}>
            <h2 className={styles.emptyTitle}>{currentTab.emptyTitle}</h2>
            {status === "" ? (
              <>
                <p className={styles.emptyBody}>
                  Share what you need built and connect with skilled freelancers on Sora.
                </p>
                <Button onClick={() => navigate("/jobs/new")}>Post a job</Button>
              </>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleTabChange("")}
              >
                Show all jobs
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className={styles.jobsGrid}>
              {jobs.map((job) => {
                const skills = Array.isArray(job.skills) ? job.skills : [];
                const visibleSkills = skills.slice(0, 3);
                const extraCount = Math.max(0, skills.length - 3);

                return (
                  <Link
                    key={job.id}
                    to={`/jobs/${job.id}`}
                    state={{ fromSearch }}
                    className={styles.jobCard}
                  >
                    <div className={styles.cardTop}>
                      <div className={styles.cardBadges}>
                        {job.category?.name && (
                          <span className={styles.categoryBadge}>
                            {job.category.name}
                          </span>
                        )}
                        <StatusBadge status={job.status} />
                      </div>
                      <span className={styles.postedTime}>
                        Posted {timeAgo(job.createdAt)}
                      </span>
                    </div>

                    <h3 className={styles.jobTitle}>{job.title}</h3>

                    {visibleSkills.length > 0 && (
                      <div className={styles.skills}>
                        {visibleSkills.map((skill) => (
                          <Chip key={skill.id} label={skill.name} />
                        ))}
                        {extraCount > 0 && (
                          <span className={styles.moreSkills}>+{extraCount} more</span>
                        )}
                      </div>
                    )}

                    <div className={styles.cardFooter}>
                      <span className={styles.budget}>
                        {formatBudget(job.budgetType, job.budgetAmount)}
                      </span>
                      <span className={styles.deadline}>
                        {formatDeadline(job.deadline)}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>

            {pagination.totalPages > 1 && (
              <nav className={styles.pagination} aria-label="My jobs pagination">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={pagination.page <= 1}
                  onClick={() => handlePageChange(pagination.page - 1)}
                >
                  Previous
                </Button>

                <span className={styles.pageInfo}>
                  Page {pagination.page} of {pagination.totalPages}
                </span>

                <Button
                  variant="secondary"
                  size="sm"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => handlePageChange(pagination.page + 1)}
                >
                  Next
                </Button>
              </nav>
            )}
          </>
        )}
      </section>
    </div>
  );
}
