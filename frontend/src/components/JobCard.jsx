import { Link } from "react-router-dom";
import { Chip } from "./Chip";
import {
  formatBudget,
  formatDeadline,
  timeAgo,
  truncateText,
} from "../utils/formatters";
import styles from "./JobCard.module.css";

export function JobCard({ job, fromSearch = "" }) {
  const skills = Array.isArray(job.skills) ? job.skills : [];
  const visibleSkills = skills.slice(0, 3);
  const extraSkillsCount = Math.max(0, skills.length - 3);
  const budgetLabel = formatBudget(job.budgetType, job.budgetAmount);
  const budgetTypeText = job.budgetType === "HOURLY" ? "Hourly" : "Fixed price";

  return (
    <Link
      to={`/jobs/${job.id}`}
      state={{ fromSearch }}
      className={styles.card}
    >
      <div className={styles.topRow}>
        {job.category?.name && (
          <span className={styles.categoryBadge}>{job.category.name}</span>
        )}
        <span className={styles.postedTime}>Posted {timeAgo(job.createdAt)}</span>
      </div>

      <h3 className={styles.title}>{job.title}</h3>

      <p className={styles.description}>{truncateText(job.description, 120)}</p>

      {visibleSkills.length > 0 && (
        <div className={styles.skills}>
          {visibleSkills.map((skill) => (
            <Chip key={skill.id} label={skill.name} />
          ))}
          {extraSkillsCount > 0 && (
            <span className={styles.moreSkills}>+{extraSkillsCount} more</span>
          )}
        </div>
      )}

      <div className={styles.footer}>
        <div className={styles.budgetGroup}>
          <span className={styles.budgetValue}>{budgetLabel}</span>
          <span className={styles.budgetType}>{budgetTypeText}</span>
        </div>

        <span className={styles.deadline}>{formatDeadline(job.deadline)}</span>
      </div>
    </Link>
  );
}
