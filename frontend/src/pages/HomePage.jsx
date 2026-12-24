import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { getCategories } from "../api/category.api";
import { getJobs } from "../api/jobs";
import { AppHeader } from "../components/AppHeader";
import { ClientDashboard } from "../components/ClientDashboard";
import { Alert } from "../components/Alert";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Select } from "../components/Select";
import { JobCard } from "../components/JobCard";
import { JobListSkeleton } from "../components/JobListSkeleton";
import { parseApiError } from "../utils/errors";
import { formatMissingItems } from "../utils/formatters";
import styles from "./HomePage.module.css";

const BUDGET_OPTIONS = [
  { value: "", label: "All" },
  { value: "FIXED", label: "Fixed price" },
  { value: "HOURLY", label: "Hourly" },
];

const JOBS_PER_PAGE = 10;

function parsePageParam(rawPage) {
  const num = Number.parseInt(rawPage || "1", 10);
  return Number.isFinite(num) && num >= 1 ? num : 1;
}

function FreelancerHome() {
  const { user, setup } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [bannerDismissed, setBannerDismissed] = useState(false);

  const page = parsePageParam(searchParams.get("page"));
  const searchParam = (searchParams.get("search") || "").trim();
  const categoryId = (searchParams.get("categoryId") || "").trim();
  const rawBudget = (searchParams.get("budgetType") || "").trim();
  const budgetType = rawBudget === "FIXED" || rawBudget === "HOURLY" ? rawBudget : "";

  const [searchInput, setSearchInput] = useState(searchParam);
  const [syncedSearchParam, setSyncedSearchParam] = useState(searchParam);
  if (searchParam !== syncedSearchParam) {
    setSyncedSearchParam(searchParam);
    setSearchInput(searchParam);
  }

  const [categories, setCategories] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: JOBS_PER_PAGE,
    total: 0,
    totalPages: 0,
  });
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const jobsTopRef = useRef(null);
  const requestSeqRef = useRef(0);

  const isFreelancer = user?.role === "FREELANCER";
  const showSetupBanner =
    isFreelancer && setup && setup.setupComplete === false && !bannerDismissed;
  const missingLabels = formatMissingItems(setup?.missing || []);

  const hasActiveFilters = Boolean(
    searchInput.trim() || searchParam || categoryId || budgetType
  );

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

  // Load categories once
  useEffect(() => {
    let active = true;

    async function loadCategories() {
      try {
        const list = await getCategories();
        if (!active) return;
        setCategories(list.filter((c) => c.isActive !== false));
      } catch {
        if (!active) return;
        setCategories([]);
      }
    }

    loadCategories();
    return () => {
      active = false;
    };
  }, []);

  // Debounce search input -> URL query param (resets page to 1)
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === searchParam) return undefined;

    const timer = setTimeout(() => {
      updateUrlParams({ search: trimmed, page: 1 });
    }, 400);

    return () => clearTimeout(timer);
  }, [searchInput, searchParam, updateUrlParams]);

  // Fetch jobs whenever URL params or retry counter change
  useEffect(() => {
    const controller = new AbortController();
    const requestSeq = ++requestSeqRef.current;

    async function fetchJobs() {
      setJobsLoading(true);
      setJobsError("");

      try {
        const data = await getJobs(
          {
            page,
            limit: JOBS_PER_PAGE,
            search: searchParam,
            categoryId,
            budgetType,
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
        setJobsLoading(false);
      } catch (error) {
        if (error?.name === "CanceledError" || error?.code === "ERR_CANCELED") {
          return;
        }
        if (requestSeq !== requestSeqRef.current) return;

        const parsed = parseApiError(error, "Unable to load jobs right now.");
        setJobsError(parsed.message);
        setJobsLoading(false);
      }
    }

    fetchJobs();

    return () => {
      controller.abort();
    };
  }, [page, searchParam, categoryId, budgetType, retryCount, updateUrlParams]);

  function handleCategoryChange(event) {
    updateUrlParams({ categoryId: event.target.value, page: 1 });
  }

  function handleBudgetTypeChange(nextBudgetType) {
    updateUrlParams({ budgetType: nextBudgetType, page: 1 });
  }

  function handleClearFilters() {
    setSearchInput("");
    updateUrlParams({
      search: "",
      categoryId: "",
      budgetType: "",
      page: 1,
    });
  }

  function handlePageChange(nextPage) {
    updateUrlParams({ page: nextPage });
    jobsTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const categoryOptions = useMemo(
    () => categories.map((cat) => ({ value: cat.id, label: cat.name })),
    [categories]
  );

  const currentQueryString = searchParams.toString();
  const fromSearch = currentQueryString ? `?${currentQueryString}` : "";

  return (
    <>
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

      <section ref={jobsTopRef} className={styles.jobsSection}>
        <div className={styles.sectionHeader}>
          <div>
            <h1 className={styles.title}>Latest jobs</h1>
            {!jobsLoading && !jobsError && (
              <p className={styles.countText}>
                Showing {pagination.total} {pagination.total === 1 ? "job" : "jobs"}
              </p>
            )}
          </div>

          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={handleClearFilters}>
              Clear filters
            </Button>
          )}
        </div>

        <div className={styles.filtersBar}>
          <div className={styles.searchBox}>
            <Input
              label="Search jobs"
              type="search"
              placeholder="Search by title or description..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              maxLength={100}
            />
          </div>

          <div className={styles.categoryFilter}>
            <Select
              label="Category"
              value={categoryId}
              onChange={handleCategoryChange}
              placeholder="All categories"
              options={categoryOptions}
            />
          </div>

          <div className={styles.budgetFilter}>
            <span className={styles.filterLabel}>Budget type</span>
            <div className={styles.segmented} role="group" aria-label="Budget type filter">
              {BUDGET_OPTIONS.map((option) => {
                const active = budgetType === option.value;
                return (
                  <button
                    key={option.label}
                    type="button"
                    aria-pressed={active}
                    className={`${styles.segmentBtn} ${
                      active ? styles.segmentBtnActive : ""
                    }`}
                    onClick={() => handleBudgetTypeChange(option.value)}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {jobsLoading ? (
          <JobListSkeleton count={4} />
        ) : jobsError ? (
          <Alert
            variant="error"
            title="Could not load jobs"
            actions={
              <Button
                size="sm"
                onClick={() => setRetryCount((prev) => prev + 1)}
              >
                Retry
              </Button>
            }
          >
            {jobsError}
          </Alert>
        ) : jobs.length === 0 ? (
          <div className={styles.emptyState}>
            <h2 className={styles.emptyTitle}>No jobs match your filters</h2>
            <p className={styles.emptyBody}>
              {hasActiveFilters
                ? "Try adjusting your search or clearing active filters."
                : "There are no open jobs available right now."}
            </p>
            {hasActiveFilters && (
              <Button variant="secondary" size="sm" onClick={handleClearFilters}>
                Clear filters
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className={styles.jobsGrid}>
              {jobs.map((job) => (
                <JobCard key={job.id} job={job} fromSearch={fromSearch} />
              ))}
            </div>

            {pagination.totalPages > 1 && (
              <nav className={styles.pagination} aria-label="Jobs pagination">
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
    </>
  );
}

export function HomePage() {
  const { user } = useAuth();
  const isClient = user?.role === "CLIENT";

  return (
    <div className={styles.page}>
      <AppHeader />

      <main className={styles.main}>
        {isClient ? <ClientDashboard /> : <FreelancerHome />}
      </main>
    </div>
  );
}
