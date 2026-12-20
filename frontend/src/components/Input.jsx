import { useId, useState } from "react";
import styles from "./Input.module.css";

export function Input({
  label,
  error,
  hint,
  type = "text",
  optional = false,
  id: providedId,
  className = "",
  ...props
}) {
  const generatedId = useId();
  const inputId = providedId || generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const resolvedType = isPassword && showPassword ? "text" : type;

  const describedBy = [error ? errorId : null, hint ? hintId : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={`${styles.field} ${className}`}>
      {label && (
        <label htmlFor={inputId} className={styles.label}>
          <span>{label}</span>
          {optional && <span className={styles.optional}>(Optional)</span>}
        </label>
      )}

      <div className={styles.inputWrapper}>
        <input
          id={inputId}
          type={resolvedType}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy || undefined}
          className={`${styles.input} ${isPassword ? styles.withToggle : ""} ${
            error ? styles.inputError : ""
          }`}
          {...props}
        />

        {isPassword && (
          <button
            type="button"
            className={styles.toggleBtn}
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        )}
      </div>

      {error && (
        <p id={errorId} className={styles.errorText} role="alert">
          {error}
        </p>
      )}

      {!error && hint && (
        <p id={hintId} className={styles.hintText}>
          {hint}
        </p>
      )}
    </div>
  );
}
