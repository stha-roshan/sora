import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { AuthLayout } from "../components/AuthLayout";
import { Input } from "../components/Input";
import { Button } from "../components/Button";
import { Alert } from "../components/Alert";
import { validateRegisterForm } from "../utils/validators";
import { parseApiError } from "../utils/errors";
import styles from "./AuthPages.module.css";

const INITIAL_VALUES = {
  role: "FREELANCER",
  name: "",
  email: "",
  phone: "",
  password: "",
  address: "",
};

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [values, setValues] = useState(INITIAL_VALUES);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleChange(field) {
    return (event) => {
      const nextValue = event.target.value;
      setValues((prev) => ({ ...prev, [field]: nextValue }));
      if (fieldErrors[field]) {
        setFieldErrors((prev) => ({ ...prev, [field]: "" }));
      }
      if (serverError) {
        setServerError("");
      }
    };
  }

  function handleRoleSelect(role) {
    setValues((prev) => ({ ...prev, role }));
    if (fieldErrors.role) {
      setFieldErrors((prev) => ({ ...prev, role: "" }));
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");

    const validationErrors = validateRegisterForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: values.name.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        password: values.password,
        role: values.role,
      };
      const trimmedAddress = values.address.trim();
      if (trimmedAddress) {
        payload.address = trimmedAddress;
      }

      const { user, setup } = await register(payload);

      if (user?.role === "FREELANCER" && setup?.setupComplete === false) {
        navigate("/setup", { replace: true });
      } else {
        navigate("/home", { replace: true });
      }
    } catch (error) {
      const parsed = parseApiError(error, "Registration failed. Please try again.");
      setServerError(parsed.message);

      const nextFieldErrors = { ...parsed.fieldErrors };
      if (parsed.status === 409) {
        const lower = parsed.message.toLowerCase();
        if (lower.includes("email")) {
          nextFieldErrors.email = parsed.message;
        } else if (lower.includes("phone")) {
          nextFieldErrors.phone = parsed.message;
        }
      }
      if (Object.keys(nextFieldErrors).length > 0) {
        setFieldErrors(nextFieldErrors);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Create your Sora account"
      subtitle="Join as a freelancer or client in just a minute."
      footer={
        <>
          Already have an account? <Link to="/login">Sign in</Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className={styles.form}>
        <fieldset className={styles.roleGroup}>
          <legend className={styles.roleLegend}>How do you want to use Sora?</legend>
          <div className={styles.roleGrid}>
            <button
              type="button"
              className={`${styles.roleCard} ${
                values.role === "FREELANCER" ? styles.roleCardActive : ""
              }`}
              onClick={() => handleRoleSelect("FREELANCER")}
              aria-pressed={values.role === "FREELANCER"}
            >
              <span className={styles.roleTitle}>I want to work</span>
              <span className={styles.roleDesc}>Freelancer</span>
            </button>

            <button
              type="button"
              className={`${styles.roleCard} ${
                values.role === "CLIENT" ? styles.roleCardActive : ""
              }`}
              onClick={() => handleRoleSelect("CLIENT")}
              aria-pressed={values.role === "CLIENT"}
            >
              <span className={styles.roleTitle}>I want to hire</span>
              <span className={styles.roleDesc}>Client</span>
            </button>
          </div>
          {fieldErrors.role && (
            <p className={styles.roleError} role="alert">
              {fieldErrors.role}
            </p>
          )}
        </fieldset>

        {serverError && <Alert variant="error">{serverError}</Alert>}

        <Input
          label="Full name"
          name="name"
          autoComplete="name"
          placeholder="Aarav Sharma"
          value={values.name}
          onChange={handleChange("name")}
          error={fieldErrors.name}
          required
        />

        <Input
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={values.email}
          onChange={handleChange("email")}
          error={fieldErrors.email}
          required
        />

        <Input
          label="Phone number"
          name="phone"
          type="tel"
          autoComplete="tel"
          placeholder="+9779800000000"
          hint="7 to 15 digits, optional leading +"
          value={values.phone}
          onChange={handleChange("phone")}
          error={fieldErrors.phone}
          required
        />

        <Input
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          value={values.password}
          onChange={handleChange("password")}
          error={fieldErrors.password}
          required
        />

        <Input
          label="Address"
          name="address"
          autoComplete="street-address"
          placeholder="Kathmandu, Nepal"
          optional
          value={values.address}
          onChange={handleChange("address")}
          error={fieldErrors.address}
        />

        <Button type="submit" loading={submitting} fullWidth>
          {submitting ? "Creating account..." : "Create account"}
        </Button>
      </form>
    </AuthLayout>
  );
}
