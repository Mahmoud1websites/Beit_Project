import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import AuthLayout from "../../components/layout/AuthLayout";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import GoogleButton from "../../components/ui/GoogleButton";
import Input from "../../components/ui/Input";
import { ArrowRightIcon } from "../../components/ui/Icons";
import { loginRequest } from "../../features/auth/api";
import type { LoginPayload } from "../../features/auth/api";
import { getRoleHomePath } from "../../features/auth/roleRoutes";
import { loginSchema } from "../../features/auth/schemas";
import { translateMessage } from "../../features/i18n/serverMessages";
import { parseApiError } from "../../services/apiError";
import { setAccessToken } from "../../services/api";
import { useLanguage } from "../../features/i18n/useLanguage";
import { validate } from "../../utils/forms";
import type { FieldErrors } from "../../utils/forms";
import type { AuthData } from "../../types/auth.types";

export default function Login() {
  const { tx } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const notice = (location.state as { notice?: string } | null)?.notice;

  const [values, setValues] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [rememberMe, setRememberMe] = useState(false);

  const mutation = useMutation({
    mutationFn: (payload: LoginPayload) => loginRequest(payload),
    onSuccess: (response) => {
      setAccessToken(response.data.accessToken);
      setFormError("");
      setErrors({});
      window.dispatchEvent(
        new CustomEvent("beit:authenticated", { detail: response.data.user })
      );
      navigate(getRoleHomePath(response.data.user.role), { replace: true });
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

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const result = validate(loginSchema, values);
    if (!result.success) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    mutation.mutate(result.data);
  }

  function handleGoogleSuccess(data: AuthData) {
    setAccessToken(data.accessToken);
    setFormError("");
    setErrors({});
    window.dispatchEvent(
      new CustomEvent("beit:authenticated", { detail: data.user })
    );
    navigate(getRoleHomePath(data.user.role), { replace: true });
  }

  function handleGoogleError(message: string) {
    setErrors({});
    setFormError(message);
  }

  return (
    <AuthLayout
      title={tx("Welcome back", "أهلاً بعودتك")}
      subtitle={tx("Sign in to continue to Beit", "سجّل الدخول للمتابعة إلى بيت")}
      footer={
        <>
          {tx("Don't have an account?", "ليس لديك حساب؟")}{" "}
          <Link to="/register">{tx("Sign up", "أنشئ حساباً")}</Link>
        </>
      }
    >
      <GoogleButton
        onSuccess={handleGoogleSuccess}
        onError={handleGoogleError}
      />

      <div className="auth-divider">
        <span>{tx("or", "أو")}</span>
      </div>

      <form onSubmit={handleSubmit} noValidate className="auth-form">
        {notice && !formError && Object.keys(errors).length === 0 && (
          <div className="span-all">
            <Alert variant="success">{translateMessage(notice)}</Alert>
          </div>
        )}

        {formError && Object.keys(errors).length === 0 && (
          <div className="span-all">
            <Alert variant="error">{formError}</Alert>
          </div>
        )}

        <div className="span-all">
          <Input
            label={tx("Email address", "البريد الإلكتروني")}
            name="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={handleChange}
            error={errors.email}
            placeholder="you@example.com"
          />
        </div>

        <div className="span-all">
          <Input
            label={tx("Password", "كلمة المرور")}
            name="password"
            type="password"
            autoComplete="current-password"
            value={values.password}
            onChange={handleChange}
            error={errors.password}
            placeholder={tx("Your password", "كلمة المرور")}
          />
        </div>

        <div className="span-all auth-options">
          <label className="auth-checkbox">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(event) => setRememberMe(event.target.checked)}
            />
            <span>{tx("Remember me", "تذكّرني")}</span>
          </label>
          <Link to="/forgot-password" className="auth-link">
            {tx("Forgot password?", "نسيت كلمة المرور؟")}
          </Link>
        </div>

        <div className="span-all">
          <Button type="submit" fullWidth loading={mutation.isPending}>
            {tx("Sign in", "تسجيل الدخول")}
            <ArrowRightIcon size={16} />
          </Button>
        </div>
      </form>
    </AuthLayout>
  );
}
