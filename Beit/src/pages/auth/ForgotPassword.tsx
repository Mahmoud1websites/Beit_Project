import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import AuthLayout from "../../components/layout/AuthLayout";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import { ArrowRightIcon } from "../../components/ui/Icons";
import { forgotPasswordRequest } from "../../features/auth/api";
import type { ForgotPasswordPayload } from "../../features/auth/api";
import { forgotPasswordSchema } from "../../features/auth/schemas";
import { translateMessage } from "../../features/i18n/serverMessages";
import { parseApiError } from "../../services/apiError";
import { useLanguage } from "../../features/i18n/useLanguage";
import { validate } from "../../utils/forms";
import type { FieldErrors } from "../../utils/forms";

export default function ForgotPassword() {
  const { tx } = useLanguage();
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const mutation = useMutation({
    mutationFn: (payload: ForgotPasswordPayload) => forgotPasswordRequest(payload),
    onSuccess: (response) => {
      setFormError("");
      setErrors({});
      setSuccessMessage(response.message);
    },
    onError: (error) => {
      const parsed = parseApiError(error);
      setSuccessMessage("");
      setErrors(parsed.fieldErrors);
      setFormError(parsed.message);
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setSuccessMessage("");

    const result = validate(forgotPasswordSchema, { email });
    if (!result.success) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    mutation.mutate(result.data);
  }

  return (
    <AuthLayout
      title={tx("Forgot your password?", "نسيت كلمة المرور؟")}
      subtitle={tx(
        "Enter your email and we'll send you a reset link.",
        "أدخل بريدك الإلكتروني وسنرسل إليك رابطاً لتغييرها."
      )}
      footer={
        <>
          {tx("Remembered it?", "تذكّرتها؟")}{" "}
          <Link to="/login">{tx("Back to sign in", "العودة إلى تسجيل الدخول")}</Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="auth-form">
        {successMessage && (
          <div className="span-all">
            <Alert variant="success">{translateMessage(successMessage)}</Alert>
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
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={errors.email}
            placeholder="you@example.com"
          />
        </div>

        <div className="span-all">
          <Button type="submit" fullWidth loading={mutation.isPending}>
            {tx("Send reset link", "إرسال الرابط")}
            <ArrowRightIcon size={16} />
          </Button>
        </div>
      </form>
    </AuthLayout>
  );
}
