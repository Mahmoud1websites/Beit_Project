import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import AuthLayout from "../../components/layout/AuthLayout";
import Input from "../../components/ui/Input";
import Select from "../../components/ui/Select";
import Button from "../../components/ui/Button";
import Alert from "../../components/ui/Alert";
import GoogleButton from "../../components/ui/GoogleButton";
import { ArrowRightIcon } from "../../components/ui/Icons";
import { registerSchema } from "../../features/auth/schemas";
import { registerRequest } from "../../features/auth/api";
import { getRoleHomePath } from "../../features/auth/roleRoutes";
import type { RegisterPayload } from "../../features/auth/api";
import { setAccessToken } from "../../services/api";
import { parseApiError } from "../../services/apiError";
import { validate } from "../../utils/forms";
import type { FieldErrors } from "../../utils/forms";
import type { AuthData } from "../../types/auth.types";

const ROLE_OPTIONS = [
  { value: "tenant", label: "Tenant" },
  { value: "landlord", label: "Landlord" },
];

export default function Register() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialRole =
    searchParams.get("role") === "landlord" ? "landlord" : "tenant";

  const [values, setValues] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    role: initialRole,
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");

  const mutation = useMutation({
    mutationFn: (payload: RegisterPayload) => registerRequest(payload),
    onSuccess: (response) => {
      // Success goes to the login page, with the server's message
      navigate("/login", { replace: true, state: { notice: response.message } });
    },
    onError: (error) => {
      const parsed = parseApiError(error);
      setErrors(parsed.fieldErrors);
      setFormError(parsed.message);
    },
  });

  function handleChange(
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const result = validate(registerSchema, values);
    if (!result.success) {
      setErrors(result.errors);
      return;
    }
    setErrors({});

    const { data } = result;
    mutation.mutate({
      full_name: data.full_name,
      email: data.email,
      password: data.password,
      role: data.role,
      // an empty phone box is not sent at all
      ...(data.phone ? { phone: data.phone } : {}),
    });
  }

  // Google sign-in: keep the token in memory, then route by user role
  function handleGoogleSuccess(data: AuthData) {
    setAccessToken(data.accessToken);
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
      title="Create your account"
      subtitle="Register as a tenant or a landlord."
      footer={
        <>
          Already have an account? <Link to="/login">Log in</Link>
        </>
      }
    >
      <GoogleButton
        role={values.role === "landlord" ? "landlord" : "tenant"}
        onSuccess={handleGoogleSuccess}
        onError={handleGoogleError}
      />

      <div className="auth-divider">
        <span>or</span>
      </div>

      <form onSubmit={handleSubmit} noValidate className="auth-form">
        {formError && Object.keys(errors).length === 0 && (
          <div className="span-all">
            <Alert variant="error">{formError}</Alert>
          </div>
        )}

        <div className="span-mobile">
          <Input
            label="Full name"
            name="full_name"
            autoComplete="name"
            value={values.full_name}
            onChange={handleChange}
            error={errors.full_name}
          />
        </div>
        <div className="span-mobile">
          <Input
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={handleChange}
            error={errors.email}
          />
        </div>
        <div>
          <Input
            label="Phone (optional)"
            name="phone"
            type="tel"
            autoComplete="tel"
            value={values.phone}
            onChange={handleChange}
            error={errors.phone}
          />
        </div>
        <div>
          <Select
            label="I am a"
            name="role"
            value={values.role}
            onChange={handleChange}
            options={ROLE_OPTIONS}
            error={errors.role}
          />
        </div>
        <div>
          <Input
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            value={values.password}
            onChange={handleChange}
            error={errors.password}
            hint="8+ characters, upper, lower, number"
            copyable
          />
        </div>
        <div>
          <Input
            label="Confirm password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            value={values.confirmPassword}
            onChange={handleChange}
            error={errors.confirmPassword}
          />
        </div>

        <div className="span-all">
          <Button type="submit" fullWidth loading={mutation.isPending}>
            Create account
            <ArrowRightIcon size={16} />
          </Button>
        </div>
      </form>
    </AuthLayout>
  );
}
