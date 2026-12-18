import { useState } from "react";
import type { ChangeEvent } from "react";
import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import AuthLayout from "../../components/layout/AuthLayout";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import { loginRequest } from "../../features/auth/api";
import type { LoginPayload } from "../../features/auth/api";
import { loginSchema } from "../../features/auth/schemas";
import { parseApiError } from "../../services/apiError";
import { setAccessToken } from "../../services/api";
import { validate } from "../../utils/forms";
import type { FieldErrors } from "../../utils/forms";

export default function Login() {
  const [values, setValues] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const mutation = useMutation({
    mutationFn: (payload: LoginPayload) => loginRequest(payload),
    onSuccess: (response) => {
      setAccessToken(response.data.accessToken);
      setFormError("");
      setErrors({});
      window.dispatchEvent(
        new CustomEvent("beit:authenticated", { detail: response.data.user })
      );
    },
    onError: (error) => {
      const parsed = parseApiError(error);
      setErrors(parsed.fieldErrors);
      setFormError(parsed.message);
    },
  });

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to continue to Beit"
      footer={
        <>
          Don&apos;t have an account? <Link to="/register">Sign up</Link>
        </>
      }
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setFormError("");
          const result = validate(loginSchema, values);
          if (!result.success) {
            setErrors(result.errors);
            return;
          }
          setErrors({});
          mutation.mutate(result.data);
        }}
        noValidate
        className="form auth-form"
      >
        {formError && Object.keys(errors).length === 0 && (
          <Alert variant="error">{formError}</Alert>
        )}

        <div className="auth-field">
          <Mail className="auth-field-icon" aria-hidden="true" />
          <label htmlFor="login-email">Email address</label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={handleChange}
            aria-invalid={Boolean(errors.email)}
            className={errors.email ? "ui-input--error" : ""}
            placeholder="you@example.com"
          />
          {errors.email && <p className="ui-field-error" role="alert">{errors.email}</p>}
        </div>

        <div className="auth-field">
          <LockKeyhole className="auth-field-icon" aria-hidden="true" />
          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            value={values.password}
            onChange={handleChange}
            aria-invalid={Boolean(errors.password)}
            className={errors.password ? "ui-input--error" : ""}
            placeholder="Your password"
          />
          <button
            type="button"
            className="auth-password-toggle"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff /> : <Eye />}
          </button>
          {errors.password && <p className="ui-field-error" role="alert">{errors.password}</p>}
        </div>

        <div className="auth-options">
          <label className="auth-checkbox">
            <input type="checkbox" />
            <span>Remember me</span>
          </label>
          <Link to="/forgot-password" className="auth-link">Forgot password?</Link>
        </div>

        <Button type="submit" fullWidth loading={mutation.isPending} className="auth-submit">
          <span>Sign in</span>
          {!mutation.isPending && <ArrowRight className="auth-submit-arrow" aria-hidden="true" />}
        </Button>
      </form>
    </AuthLayout>
  );
}
