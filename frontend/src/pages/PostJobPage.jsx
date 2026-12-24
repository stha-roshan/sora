import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getCategories } from "../api/category.api";
import { getSkills } from "../api/skill.api";
import { createJob } from "../api/jobs";
import { AppHeader } from "../components/AppHeader";
import { Alert } from "../components/Alert";
import { Button } from "../components/Button";
import { Chip } from "../components/Chip";
import { Input } from "../components/Input";
import { Modal } from "../components/Modal";
import { Select } from "../components/Select";
import { Spinner } from "../components/Spinner";
import { parseApiError } from "../utils/errors";
import {
  getTomorrowDateString,
  JOB_DESCRIPTION_MAX,
  JOB_DESCRIPTION_MIN,
  JOB_SKILLS_MAX,
  JOB_SKILLS_MIN,
  JOB_TITLE_MAX,
  JOB_TITLE_MIN,
  validateJobField,
  validateJobForm,
} from "../utils/validators";
import styles from "./PostJobPage.module.css";

const BUDGET_TYPES = [
  { value: "FIXED", label: "Fixed price" },
  { value: "HOURLY", label: "Hourly rate" },
];

export function PostJobPage() {
  const navigate = useNavigate();
  const tomorrow = useMemo(() => getTomorrowDateString(), []);

  // Catalog loading state
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [categories, setCategories] = useState([]);
  const [skillQuery, setSkillQuery] = useState("");
  const [skillResults, setSkillResults] = useState([]);
  const [skillsLoading, setSkillsLoading] = useState(false);
  const [skillsSearchError, setSkillsSearchError] = useState("");
  const [hasAnySkills, setHasAnySkills] = useState(true);

  // Form fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [budgetType, setBudgetType] = useState("FIXED");
  const [budgetAmount, setBudgetAmount] = useState("");
  const [deadline, setDeadline] = useState("");

  // Validation & submit state
  const [touched, setTouched] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);

  const submittingRef = useRef(false);
  const allowLeaveRef = useRef(false);
  const topErrorRef = useRef(null);

  const titleRef = useRef(null);
  const descriptionRef = useRef(null);
  const categoryRef = useRef(null);
  const skillSearchRef = useRef(null);
  const budgetAmountRef = useRef(null);
  const deadlineRef = useRef(null);

  const formValues = useMemo(
    () => ({
      title,
      description,
      categoryId,
      skillIds: selectedSkills.map((s) => s.id),
      budgetType,
      budgetAmount,
      deadline,
    }),
    [title, description, categoryId, selectedSkills, budgetType, budgetAmount, deadline]
  );

  const isDirty = Boolean(
    title.trim() ||
      description.trim() ||
      categoryId ||
      selectedSkills.length > 0 ||
      budgetType !== "FIXED" ||
      budgetAmount !== "" ||
      deadline !== ""
  );

  // Load initial active categories & skills
  useEffect(() => {
    let active = true;

    async function loadCatalogs() {
      setCatalogLoading(true);
      setCatalogError("");

      try {
        const [catList, skillList] = await Promise.all([
          getCategories(),
          getSkills(""),
        ]);
        if (!active) return;

        const activeCategories = catList.filter((c) => c.isActive !== false);
        const activeSkills = skillList.filter((s) => s.isActive !== false);

        setCategories(activeCategories);
        setSkillResults(activeSkills);
        setHasAnySkills(activeSkills.length > 0);
      } catch (error) {
        if (!active) return;
        const parsed = parseApiError(
          error,
          "Could not load categories and skills. Please refresh and try again."
        );
        setCatalogError(parsed.message);
      } finally {
        if (active) {
          setCatalogLoading(false);
        }
      }
    }

    loadCatalogs();
    return () => {
      active = false;
    };
  }, []);

  // Debounced skill search
  useEffect(() => {
    if (catalogLoading) return undefined;

    let active = true;
    const timer = setTimeout(async () => {
      setSkillsLoading(true);
      setSkillsSearchError("");
      try {
        const list = await getSkills(skillQuery);
        if (!active) return;
        const activeList = list.filter((s) => s.isActive !== false);
        setSkillResults(activeList);
        if (!skillQuery.trim()) {
          setHasAnySkills(activeList.length > 0);
        }
      } catch (error) {
        if (!active) return;
        const parsed = parseApiError(error, "Could not search skills.");
        setSkillsSearchError(parsed.message);
      } finally {
        if (active) {
          setSkillsLoading(false);
        }
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [skillQuery, catalogLoading]);

  // Warn on browser refresh/tab close if unsaved changes exist
  useEffect(() => {
    if (!isDirty || allowLeaveRef.current) return undefined;

    function handleBeforeUnload(event) {
      if (allowLeaveRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  function validateSingleField(field, nextValues) {
    const errorMsg = validateJobField(field, nextValues);
    setFieldErrors((prev) => ({ ...prev, [field]: errorMsg }));
    return errorMsg;
  }

  function handleBlur(field) {
    setTouched((prev) => ({ ...prev, [field]: true }));
    validateSingleField(field, formValues);
  }

  function handleSkillSelect(skill) {
    if (selectedSkills.some((s) => s.id === skill.id)) return;
    if (selectedSkills.length >= JOB_SKILLS_MAX) {
      setTouched((prev) => ({ ...prev, skillIds: true }));
      setFieldErrors((prev) => ({
        ...prev,
        skillIds: `You can select at most ${JOB_SKILLS_MAX} skills`,
      }));
      return;
    }

    const nextSkills = [...selectedSkills, { id: skill.id, name: skill.name }];
    setSelectedSkills(nextSkills);
    setTouched((prev) => ({ ...prev, skillIds: true }));
    validateSingleField("skillIds", {
      ...formValues,
      skillIds: nextSkills.map((s) => s.id),
    });
  }

  function handleSkillRemove(skillId) {
    const nextSkills = selectedSkills.filter((s) => s.id !== skillId);
    setSelectedSkills(nextSkills);
    setTouched((prev) => ({ ...prev, skillIds: true }));
    validateSingleField("skillIds", {
      ...formValues,
      skillIds: nextSkills.map((s) => s.id),
    });
  }

  function focusFirstInvalid(errors) {
    const order = [
      { key: "title", ref: titleRef },
      { key: "description", ref: descriptionRef },
      { key: "categoryId", ref: categoryRef },
      { key: "skillIds", ref: skillSearchRef },
      { key: "budgetAmount", ref: budgetAmountRef },
      { key: "deadline", ref: deadlineRef },
    ];

    for (const item of order) {
      if (errors[item.key] && item.ref.current) {
        item.ref.current.focus();
        break;
      }
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submittingRef.current) return;

    setServerError("");

    const allTouched = {
      title: true,
      description: true,
      categoryId: true,
      skillIds: true,
      budgetType: true,
      budgetAmount: true,
      deadline: true,
    };
    setTouched(allTouched);

    const validationErrors = validateJobForm(formValues);
    setFieldErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      focusFirstInvalid(validationErrors);
      return;
    }

    const payload = {
      title: title.trim(),
      description: description.trim(),
      categoryId,
      skillIds: selectedSkills.map((s) => s.id),
      budgetType,
      budgetAmount: Number(budgetAmount),
    };

    const trimmedDeadline = deadline.trim();
    if (trimmedDeadline) {
      payload.deadline = trimmedDeadline;
    }

    submittingRef.current = true;
    setSubmitting(true);

    try {
      const created = await createJob(payload);
      allowLeaveRef.current = true;
      navigate(`/jobs/${created.id}`, {
        replace: true,
        state: { justCreated: true },
      });
    } catch (error) {
      const parsed = parseApiError(error, "Could not post your job. Please try again.");
      setServerError(parsed.message);
      if (Object.keys(parsed.fieldErrors).length > 0) {
        setFieldErrors((prev) => ({ ...prev, ...parsed.fieldErrors }));
      }
      topErrorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  function handleCancelClick() {
    if (isDirty) {
      setCancelModalOpen(true);
      return;
    }
    navigate("/home");
  }

  function handleConfirmLeave() {
    allowLeaveRef.current = true;
    setCancelModalOpen(false);
    navigate("/home");
  }

  const titleLength = title.trim().length;
  const descriptionLength = description.trim().length;
  const selectedIds = new Set(selectedSkills.map((s) => s.id));
  const missingCatalogs = !catalogLoading && !catalogError && (categories.length === 0 || !hasAnySkills);

  return (
    <div className={styles.page}>
      <AppHeader />

      <main className={styles.main}>
        <div className={styles.headerBlock}>
          <h1 className={styles.heading}>Post a job</h1>
          <p className={styles.subheading}>
            Describe your project so qualified freelancers on Sora can find it.
          </p>
        </div>

        {catalogLoading ? (
          <div className={styles.loadingCard}>
            <Spinner size="lg" label="Loading job form" />
            <p>Loading categories and skills...</p>
          </div>
        ) : catalogError ? (
          <Alert
            variant="error"
            title="Could not prepare the job form"
            actions={
              <Button variant="secondary" size="sm" onClick={() => navigate("/home")}>
                Back to My jobs
              </Button>
            }
          >
            {catalogError}
          </Alert>
        ) : missingCatalogs ? (
          <Alert
            variant="warning"
            title="Categories or skills are not available yet"
            actions={
              <Button variant="secondary" size="sm" onClick={() => navigate("/home")}>
                Back to My jobs
              </Button>
            }
          >
            {categories.length === 0
              ? "There are no active job categories available right now. Please try again later."
              : "There are no active skills available right now. Please try again later."}
          </Alert>
        ) : (
          <form onSubmit={handleSubmit} className={styles.card} noValidate>
            <div ref={topErrorRef}>
              {serverError && (
                <Alert variant="error" onDismiss={() => setServerError("")}>
                  {serverError}
                </Alert>
              )}
            </div>

            {/* 1. Title */}
            <div className={styles.fieldBlock}>
              <div className={styles.labelRow}>
                <label htmlFor="job-title" className={styles.label}>
                  Job title
                </label>
                <span
                  className={`${styles.counter} ${
                    titleLength > JOB_TITLE_MAX ? styles.counterError : ""
                  }`}
                >
                  {titleLength} / {JOB_TITLE_MAX} (min {JOB_TITLE_MIN})
                </span>
              </div>
              <Input
                ref={titleRef}
                id="job-title"
                name="title"
                placeholder="e.g. Build a responsive React dashboard for inventory tracking"
                value={title}
                onChange={(e) => {
                  const next = e.target.value;
                  setTitle(next);
                  if (touched.title) {
                    validateSingleField("title", { ...formValues, title: next });
                  }
                }}
                onBlur={() => handleBlur("title")}
                error={touched.title ? fieldErrors.title : ""}
                maxLength={JOB_TITLE_MAX + 20}
                required
              />
            </div>

            {/* 2. Description */}
            <div className={styles.fieldBlock}>
              <div className={styles.labelRow}>
                <label htmlFor="job-description" className={styles.label}>
                  Description
                </label>
                <span
                  className={`${styles.counter} ${
                    descriptionLength > JOB_DESCRIPTION_MAX ? styles.counterError : ""
                  }`}
                >
                  {descriptionLength} / {JOB_DESCRIPTION_MAX} (min {JOB_DESCRIPTION_MIN})
                </span>
              </div>
              <textarea
                ref={descriptionRef}
                id="job-description"
                name="description"
                rows={6}
                value={description}
                onChange={(e) => {
                  const next = e.target.value;
                  setDescription(next);
                  if (touched.description) {
                    validateSingleField("description", {
                      ...formValues,
                      description: next,
                    });
                  }
                }}
                onBlur={() => handleBlur("description")}
                placeholder="Outline the deliverables, timeline expectations, and any technical requirements..."
                aria-invalid={Boolean(touched.description && fieldErrors.description)}
                aria-describedby={
                  touched.description && fieldErrors.description
                    ? "job-description-error"
                    : undefined
                }
                className={`${styles.textarea} ${
                  touched.description && fieldErrors.description
                    ? styles.textareaError
                    : ""
                }`}
              />
              {touched.description && fieldErrors.description && (
                <p id="job-description-error" className={styles.errorText} role="alert">
                  {fieldErrors.description}
                </p>
              )}
            </div>

            {/* 3. Category */}
            <Select
              ref={categoryRef}
              label="Category"
              name="categoryId"
              value={categoryId}
              placeholder="Select a category"
              options={categories.map((c) => ({ value: c.id, label: c.name }))}
              onChange={(e) => {
                const next = e.target.value;
                setCategoryId(next);
                setTouched((prev) => ({ ...prev, categoryId: true }));
                validateSingleField("categoryId", { ...formValues, categoryId: next });
              }}
              onBlur={() => handleBlur("categoryId")}
              error={touched.categoryId ? fieldErrors.categoryId : ""}
              required
            />

            {/* 4. Skills */}
            <div className={styles.fieldBlock}>
              <div className={styles.labelRow}>
                <span className={styles.label}>Required skills</span>
                <span className={styles.counter} aria-live="polite">
                  {selectedSkills.length} / {JOB_SKILLS_MAX} selected (min{" "}
                  {JOB_SKILLS_MIN})
                </span>
              </div>

              {selectedSkills.length > 0 && (
                <div className={styles.chipList} aria-label="Selected skills">
                  {selectedSkills.map((skill) => (
                    <Chip
                      key={skill.id}
                      label={skill.name}
                      onRemove={() => handleSkillRemove(skill.id)}
                      disabled={submitting}
                    />
                  ))}
                </div>
              )}

              <Input
                ref={skillSearchRef}
                label="Search skills"
                type="search"
                placeholder="Search skills (e.g. React, PostgreSQL, UI Design)..."
                value={skillQuery}
                onChange={(e) => setSkillQuery(e.target.value)}
                onBlur={() => handleBlur("skillIds")}
                error={touched.skillIds ? fieldErrors.skillIds : ""}
              />

              {skillsSearchError && <Alert variant="error">{skillsSearchError}</Alert>}

              {skillsLoading ? (
                <div className={styles.inlineLoading}>
                  <Spinner size="sm" label="Searching skills" inline />
                  <span>Searching skills...</span>
                </div>
              ) : skillResults.length === 0 ? (
                <p className={styles.emptySkills}>
                  No matching skills found for &ldquo;{skillQuery}&rdquo;.
                </p>
              ) : (
                <div
                  className={styles.skillResults}
                  role="listbox"
                  aria-label="Available skills"
                >
                  {skillResults.map((skill) => {
                    const isSelected = selectedIds.has(skill.id);
                    const atLimit = selectedSkills.length >= JOB_SKILLS_MAX;
                    return (
                      <button
                        key={skill.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        disabled={isSelected || atLimit || submitting}
                        className={`${styles.skillOption} ${
                          isSelected ? styles.skillOptionSelected : ""
                        }`}
                        onClick={() => handleSkillSelect(skill)}
                      >
                        <span>{skill.name}</span>
                        <span className={styles.skillAction}>
                          {isSelected ? "Added" : "+ Add"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 5. Budget type */}
            <fieldset className={styles.budgetTypeFieldset}>
              <legend className={styles.label}>Budget type</legend>
              <div className={styles.budgetTypeGrid}>
                {BUDGET_TYPES.map((option) => {
                  const active = budgetType === option.value;
                  return (
                    <label
                      key={option.value}
                      className={`${styles.radioCard} ${
                        active ? styles.radioCardActive : ""
                      }`}
                    >
                      <input
                        type="radio"
                        name="budgetType"
                        value={option.value}
                        checked={active}
                        onChange={() => {
                          setBudgetType(option.value);
                          setTouched((prev) => ({ ...prev, budgetType: true }));
                          validateSingleField("budgetType", {
                            ...formValues,
                            budgetType: option.value,
                          });
                        }}
                        className={styles.radioInput}
                      />
                      <span className={styles.radioLabel}>{option.label}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* 6. Budget amount */}
            <Input
              ref={budgetAmountRef}
              label={
                budgetType === "HOURLY"
                  ? "Hourly rate (NPR per hour)"
                  : "Total budget (NPR)"
              }
              name="budgetAmount"
              type="number"
              min="1"
              max="10000000"
              step="any"
              placeholder={budgetType === "HOURLY" ? "e.g. 1200" : "e.g. 35000"}
              hint={
                budgetType === "HOURLY"
                  ? "Amount paid per hour in Nepalese Rupees (positive number)"
                  : "Total fixed price for the whole project in Nepalese Rupees"
              }
              value={budgetAmount}
              onChange={(e) => {
                const next = e.target.value;
                setBudgetAmount(next);
                if (touched.budgetAmount) {
                  validateSingleField("budgetAmount", {
                    ...formValues,
                    budgetAmount: next,
                  });
                }
              }}
              onBlur={() => handleBlur("budgetAmount")}
              error={touched.budgetAmount ? fieldErrors.budgetAmount : ""}
              required
            />

            {/* 7. Deadline */}
            <Input
              ref={deadlineRef}
              label="Deadline"
              name="deadline"
              type="date"
              min={tomorrow}
              optional
              hint="Leave empty if the timeline is flexible. Must be a future date."
              value={deadline}
              onChange={(e) => {
                const next = e.target.value;
                setDeadline(next);
                if (touched.deadline) {
                  validateSingleField("deadline", { ...formValues, deadline: next });
                }
              }}
              onBlur={() => handleBlur("deadline")}
              error={touched.deadline ? fieldErrors.deadline : ""}
            />

            <div className={styles.actionsRow}>
              <Button
                type="button"
                variant="ghost"
                onClick={handleCancelClick}
                disabled={submitting}
              >
                Cancel
              </Button>

              <Button type="submit" loading={submitting} disabled={submitting}>
                {submitting ? "Posting job..." : "Post job"}
              </Button>
            </div>
          </form>
        )}
      </main>

      <Modal
        isOpen={cancelModalOpen}
        onClose={() => setCancelModalOpen(false)}
        title="Discard unsaved job?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCancelModalOpen(false)}>
              Keep editing
            </Button>
            <Button variant="danger" onClick={handleConfirmLeave}>
              Discard &amp; leave
            </Button>
          </>
        }
      >
        <p>
          You have unsaved changes in your job post. If you leave now, your entered
          details will be lost.
        </p>
      </Modal>
    </div>
  );
}
