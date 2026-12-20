import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import * as categoryApi from "../api/category.api";
import * as skillApi from "../api/skill.api";
import * as freelancerApi from "../api/freelancer.api";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Select } from "../components/Select";
import { Alert } from "../components/Alert";
import { Chip } from "../components/Chip";
import { Spinner } from "../components/Spinner";
import { parseApiError } from "../utils/errors";
import { formatMissingItems } from "../utils/formatters";
import {
  BIO_MAX_LENGTH,
  BIO_MIN_LENGTH,
  MAX_SKILLS,
  validateBio,
  validateHourlyRate,
} from "../utils/validators";
import styles from "./SetupPage.module.css";

export function SetupPage() {
  const { user, setup, syncSetupFromProfile } = useAuth();
  const navigate = useNavigate();
  const redirectTimerRef = useRef(null);

  const [step, setStep] = useState(1);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Catalog data
  const [categories, setCategories] = useState([]);
  const [skillQuery, setSkillQuery] = useState("");
  const [skillResults, setSkillResults] = useState([]);
  const [skillsLoading, setSkillsLoading] = useState(false);
  const [skillsLoadError, setSkillsLoadError] = useState("");
  const [hasAnySkills, setHasAnySkills] = useState(true);

  // Form state
  const [categoryId, setCategoryId] = useState("");
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [bio, setBio] = useState("");
  const [hourlyRate, setHourlyRate] = useState("");

  // Save / feedback state
  const [savingStep1, setSavingStep1] = useState(false);
  const [savingStep2, setSavingStep2] = useState(false);
  const [stepError, setStepError] = useState("");
  const [stepSuccess, setStepSuccess] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [completedBanner, setCompletedBanner] = useState(false);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  // Load initial profile, categories, and initial skills list
  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      setInitialLoading(true);
      setLoadError("");

      try {
        const [profile, categoryList, initialSkills] = await Promise.all([
          freelancerApi.getMyProfile(),
          categoryApi.getCategories(),
          skillApi.getSkills(""),
        ]);

        if (!active) return;

        const activeCategories = categoryList.filter((c) => c.isActive !== false);
        const activeSkills = initialSkills.filter((s) => s.isActive !== false);

        setCategories(activeCategories);
        setSkillResults(activeSkills);
        setHasAnySkills(activeSkills.length > 0);

        setCategoryId(profile?.category?.id || "");
        setSelectedSkills(Array.isArray(profile?.skills) ? profile.skills : []);
        setBio(profile?.bio || "");
        setHourlyRate(
          profile?.hourlyRate !== null && profile?.hourlyRate !== undefined
            ? String(profile.hourlyRate)
            : ""
        );

        syncSetupFromProfile(profile);
      } catch (error) {
        if (!active) return;
        const parsed = parseApiError(error, "Unable to load your profile setup.");
        setLoadError(parsed.message);
      } finally {
        if (active) {
          setInitialLoading(false);
        }
      }
    }

    loadInitialData();
    return () => {
      active = false;
    };
  }, [syncSetupFromProfile]);

  // Debounced skill search
  useEffect(() => {
    if (initialLoading) return undefined;

    let active = true;
    const timer = setTimeout(async () => {
      setSkillsLoading(true);
      setSkillsLoadError("");
      try {
        const list = await skillApi.getSkills(skillQuery);
        if (!active) return;
        const activeList = list.filter((s) => s.isActive !== false);
        setSkillResults(activeList);
        if (!skillQuery.trim()) {
          setHasAnySkills(activeList.length > 0);
        }
      } catch (error) {
        if (!active) return;
        const parsed = parseApiError(error, "Could not search skills.");
        setSkillsLoadError(parsed.message);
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
  }, [skillQuery, initialLoading]);

  function handleSelectSkill(skill) {
    setStepError("");
    setFieldErrors((prev) => ({ ...prev, skillIds: "" }));

    if (selectedSkills.some((s) => s.id === skill.id)) return;
    if (selectedSkills.length >= MAX_SKILLS) {
      setFieldErrors((prev) => ({
        ...prev,
        skillIds: `You can select at most ${MAX_SKILLS} skills.`,
      }));
      return;
    }

    setSelectedSkills((prev) => [...prev, { id: skill.id, name: skill.name }]);
  }

  function handleRemoveSkill(skillId) {
    setFieldErrors((prev) => ({ ...prev, skillIds: "" }));
    setSelectedSkills((prev) => prev.filter((s) => s.id !== skillId));
  }

  function handleStepChange(targetStep) {
    setStepError("");
    setStepSuccess("");
    setFieldErrors({});
    setStep(targetStep);
  }

  function handleProfileSaveSuccess(latestProfile, savedMessage, advanceToStep2 = false) {
    syncSetupFromProfile(latestProfile);

    if (latestProfile?.setupComplete) {
      setCompletedBanner(true);
      setStepSuccess("Your profile is complete! Taking you to Sora home...");
      redirectTimerRef.current = setTimeout(() => {
        navigate("/home", { replace: true });
      }, 1200);
      return;
    }

    setStepSuccess(savedMessage);
    if (advanceToStep2) {
      setStep(2);
    }
  }

  async function handleSaveStep1(event, { goNext = false } = {}) {
    event?.preventDefault();
    setStepError("");
    setStepSuccess("");
    setFieldErrors({});

    if (categories.length > 0 && !categoryId && selectedSkills.length === 0) {
      setFieldErrors({ categoryId: "Please choose a category or select skills to save." });
      return;
    }

    setSavingStep1(true);
    try {
      let latestProfile = null;

      if (categoryId) {
        latestProfile = await freelancerApi.updateMyProfile({ categoryId });
      }

      latestProfile = await freelancerApi.updateMySkills(
        selectedSkills.map((s) => s.id)
      );

      handleProfileSaveSuccess(
        latestProfile,
        goNext
          ? "Category and skills saved. Continue with Step 2 below."
          : "Category and skills saved.",
        goNext
      );
    } catch (error) {
      const parsed = parseApiError(error, "Could not save category and skills.");
      setStepError(parsed.message);
      if (Object.keys(parsed.fieldErrors).length > 0) {
        setFieldErrors(parsed.fieldErrors);
      }
    } finally {
      setSavingStep1(false);
    }
  }

  async function handleSaveStep2(event) {
    event.preventDefault();
    setStepError("");
    setStepSuccess("");

    const nextErrors = {};
    const trimmedBio = bio.trim();
    const hasBio = trimmedBio.length > 0;
    const hasRate = hourlyRate !== "" && hourlyRate !== null && hourlyRate !== undefined;

    if (!hasBio && !hasRate) {
      nextErrors.bio = `Bio must be at least ${BIO_MIN_LENGTH} characters`;
      nextErrors.hourlyRate = "Hourly rate is required";
    } else {
      if (hasBio) {
        const bioErr = validateBio(bio);
        if (bioErr) nextErrors.bio = bioErr;
      }
      if (hasRate) {
        const rateErr = validateHourlyRate(hourlyRate);
        if (rateErr) nextErrors.hourlyRate = rateErr;
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setSavingStep2(true);

    try {
      const payload = {};
      if (hasBio) payload.bio = trimmedBio;
      if (hasRate) payload.hourlyRate = Number(hourlyRate);

      const latestProfile = await freelancerApi.updateMyProfile(payload);
      handleProfileSaveSuccess(latestProfile, "Bio and hourly rate saved.");
    } catch (error) {
      const parsed = parseApiError(error, "Could not save your profile details.");
      setStepError(parsed.message);
      if (Object.keys(parsed.fieldErrors).length > 0) {
        setFieldErrors(parsed.fieldErrors);
      }
    } finally {
      setSavingStep2(false);
    }
  }

  const missingLabels = formatMissingItems(setup?.missing || []);
  const bioTrimmedLength = bio.trim().length;
  const selectedIds = new Set(selectedSkills.map((s) => s.id));

  if (initialLoading) {
    return (
      <div className={styles.page}>
        <div className={styles.loadingCard}>
          <Spinner size="lg" label="Loading freelancer setup" />
          <p>Loading your freelancer profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <header className={styles.topBar}>
        <div className={styles.brand}>
          <span className={styles.logoMark} aria-hidden="true">
            S
          </span>
          <span className={styles.brandName}>Sora</span>
        </div>

        <Button variant="ghost" size="sm" onClick={() => navigate("/home")}>
          Skip for now
        </Button>
      </header>

      <main className={styles.container}>
        <div className={styles.intro}>
          <h1 className={styles.heading}>Set up your freelancer profile</h1>
          <p className={styles.subheading}>
            Hi {user?.name || "there"} — complete these two quick steps so clients can find
            and hire you. You can skip and finish anytime.
          </p>
        </div>

        {/* Progress indicator */}
        <nav className={styles.stepper} aria-label="Setup steps">
          <button
            type="button"
            className={`${styles.stepTab} ${step === 1 ? styles.stepTabActive : ""}`}
            onClick={() => handleStepChange(1)}
            aria-current={step === 1 ? "step" : undefined}
          >
            <span className={styles.stepNum}>1</span>
            <span>What do you do?</span>
          </button>

          <button
            type="button"
            className={`${styles.stepTab} ${step === 2 ? styles.stepTabActive : ""}`}
            onClick={() => handleStepChange(2)}
            aria-current={step === 2 ? "step" : undefined}
          >
            <span className={styles.stepNum}>2</span>
            <span>Tell clients about you</span>
          </button>
        </nav>

        {loadError && (
          <Alert variant="error" title="Could not load saved profile">
            {loadError}
          </Alert>
        )}

        {completedBanner && (
          <Alert
            variant="success"
            title="Profile complete!"
            actions={
              <Button size="sm" onClick={() => navigate("/home", { replace: true })}>
                Go to Home
              </Button>
            }
          >
            {stepSuccess}
          </Alert>
        )}

        {!completedBanner && setup && !setup.setupComplete && missingLabels.length > 0 && (
          <Alert variant="info" title="Remaining items for a complete profile">
            Still needed: {missingLabels.join(", ")}.
          </Alert>
        )}

        {!completedBanner && stepSuccess && (
          <Alert variant="success" onDismiss={() => setStepSuccess("")}>
            {stepSuccess}
          </Alert>
        )}

        {stepError && (
          <Alert variant="error" onDismiss={() => setStepError("")}>
            {stepError}
          </Alert>
        )}

        <section className={styles.card}>
          {step === 1 ? (
            <form
              onSubmit={(e) => handleSaveStep1(e, { goNext: true })}
              className={styles.form}
              noValidate
            >
              <div>
                <h2 className={styles.stepTitle}>Step 1: What do you do?</h2>
                <p className={styles.stepSubtitle}>
                  Choose your primary category and up to {MAX_SKILLS} skills.
                </p>
              </div>

              {categories.length === 0 ? (
                <Alert variant="warning" title="No categories yet">
                  Categories have not been added yet. You can still pick skills or skip
                  this step for now.
                </Alert>
              ) : (
                <Select
                  label="Primary category"
                  value={categoryId}
                  onChange={(e) => {
                    setCategoryId(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, categoryId: "" }));
                  }}
                  placeholder="Select a category"
                  options={categories.map((cat) => ({
                    value: cat.id,
                    label: cat.name,
                  }))}
                  error={fieldErrors.categoryId}
                />
              )}

              <div className={styles.skillsSection}>
                <div className={styles.skillsHeader}>
                  <span className={styles.skillsLabel}>Skills</span>
                  <span className={styles.counter} aria-live="polite">
                    {selectedSkills.length} / {MAX_SKILLS} selected
                  </span>
                </div>

                {selectedSkills.length > 0 && (
                  <div className={styles.chipList} aria-label="Selected skills">
                    {selectedSkills.map((skill) => (
                      <Chip
                        key={skill.id}
                        label={skill.name}
                        onRemove={() => handleRemoveSkill(skill.id)}
                        disabled={savingStep1}
                      />
                    ))}
                  </div>
                )}

                <Input
                  label="Search skills"
                  placeholder="Type to filter skills (e.g. React, UI Design)..."
                  value={skillQuery}
                  onChange={(e) => setSkillQuery(e.target.value)}
                  error={fieldErrors.skillIds}
                />

                {skillsLoadError && <Alert variant="error">{skillsLoadError}</Alert>}

                {skillsLoading ? (
                  <div className={styles.inlineLoading}>
                    <Spinner size="sm" label="Searching skills" inline />
                    <span>Searching skills...</span>
                  </div>
                ) : !hasAnySkills && !skillQuery.trim() ? (
                  <p className={styles.emptyState}>
                    No skills yet. You can skip for now and add skills later.
                  </p>
                ) : skillResults.length === 0 ? (
                  <p className={styles.emptyState}>
                    No matching skills found for &ldquo;{skillQuery}&rdquo;.
                  </p>
                ) : (
                  <div className={styles.skillResults} role="listbox" aria-label="Available skills">
                    {skillResults.map((skill) => {
                      const isSelected = selectedIds.has(skill.id);
                      const atLimit = selectedSkills.length >= MAX_SKILLS;
                      return (
                        <button
                          key={skill.id}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          disabled={isSelected || atLimit || savingStep1}
                          className={`${styles.skillOption} ${
                            isSelected ? styles.skillOptionSelected : ""
                          }`}
                          onClick={() => handleSelectSkill(skill)}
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

              <div className={styles.actionsRow}>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => handleSaveStep1(null, { goNext: false })}
                  loading={savingStep1}
                >
                  Save Step 1
                </Button>

                <div className={styles.rightActions}>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => navigate("/home")}
                    disabled={savingStep1}
                  >
                    Skip for now
                  </Button>
                  <Button type="submit" loading={savingStep1}>
                    Save &amp; Next
                  </Button>
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSaveStep2} className={styles.form} noValidate>
              <div>
                <h2 className={styles.stepTitle}>Step 2: Tell clients about you</h2>
                <p className={styles.stepSubtitle}>
                  Write a short bio and set your hourly rate in NPR.
                </p>
              </div>

              <div className={styles.textareaGroup}>
                <div className={styles.textareaHeader}>
                  <label htmlFor="freelancer-bio" className={styles.textareaLabel}>
                    Bio
                  </label>
                  <span
                    className={`${styles.counter} ${
                      bioTrimmedLength > BIO_MAX_LENGTH ? styles.counterError : ""
                    }`}
                  >
                    {bioTrimmedLength} / {BIO_MAX_LENGTH} (min {BIO_MIN_LENGTH})
                  </span>
                </div>
                <textarea
                  id="freelancer-bio"
                  rows={5}
                  value={bio}
                  onChange={(e) => {
                    setBio(e.target.value);
                    if (fieldErrors.bio) {
                      setFieldErrors((prev) => ({ ...prev, bio: "" }));
                    }
                  }}
                  placeholder="Describe your experience, what kind of projects you build, and how you work with clients..."
                  aria-invalid={Boolean(fieldErrors.bio)}
                  aria-describedby={fieldErrors.bio ? "freelancer-bio-error" : undefined}
                  className={`${styles.textarea} ${
                    fieldErrors.bio ? styles.textareaError : ""
                  }`}
                />
                {fieldErrors.bio && (
                  <p id="freelancer-bio-error" className={styles.errorText} role="alert">
                    {fieldErrors.bio}
                  </p>
                )}
              </div>

              <Input
                label="Hourly rate (NPR)"
                name="hourlyRate"
                type="number"
                min="1"
                max="100000"
                step="any"
                placeholder="e.g. 1200"
                hint="Positive amount in Nepalese Rupees (max NPR 100,000)"
                value={hourlyRate}
                onChange={(e) => {
                  setHourlyRate(e.target.value);
                  if (fieldErrors.hourlyRate) {
                    setFieldErrors((prev) => ({ ...prev, hourlyRate: "" }));
                  }
                }}
                error={fieldErrors.hourlyRate}
              />

              <div className={styles.actionsRow}>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => handleStepChange(1)}
                  disabled={savingStep2}
                >
                  Back to Step 1
                </Button>

                <div className={styles.rightActions}>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => navigate("/home")}
                    disabled={savingStep2}
                  >
                    Skip for now
                  </Button>
                  <Button type="submit" loading={savingStep2}>
                    {savingStep2 ? "Saving..." : "Save Profile"}
                  </Button>
                </div>
              </div>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
