import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import AuthLayout from "../../components/layout/AuthLayout";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import { ArrowRightIcon } from "../../components/ui/Icons";
import { resetPasswordRequest } from "../../features/auth/api";
import type { ResetPasswordPayload } from "../../features/auth/api";
import { resetPasswordSchema } from "../../features/auth/schemas";
import { parseApiError } from "../../services/apiError";
import { useLanguage } from "../../features/i18n/useLanguage";
import { validate } from "../../utils/forms";
import type { FieldErrors } from "../../utils/forms";

export default function ResetPassword() {
  const { tx } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";

  const [values, setValues] = useState({ password: "", confirmPassword: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");

  const mutation = useMutation({
    mutationFn: (payload: ResetPasswordPayload) => resetPasswordRequest(payload),
    onSuccess: (response) => {
      navigate("/login", { replace: true, state: { notice: response.message } });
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

    const result = validate(resetPasswordSchema, values);
    if (!result.success) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    mutation.mutate({ token, password: result.data.password });
  }

  return (
    <AuthLayout
      title={tx("Choose a new password", "اختر كلمة مرور جديدة")}
      subtitle={tx("Enter a strong password for your Beit account.", "أدخل كلمة مرور قوية لحسابك في بيت.")}
      footer={
        <>
          {tx("Need a new link?", "تحتاج إلى رابط جديد؟")}{" "}
          <Link to="/forgot-password">{tx("Request one", "اطلب رابطاً")}</Link>
        </>
      }
    >
      {!token ? (
        <div className="form">
          <Alert variant="error">
            {tx(
              "This reset link is missing or invalid. Please request a new one.",
              "هذا الرابط ناقص أو غير صالح. اطلب رابطاً جديداً."
            )}
          </Alert>
          <Link to="/forgot-password" className="ui-button ui-button--primary ui-button--full">
            {tx("Request new reset link", "طلب رابط جديد")}
            <ArrowRightIcon size={16} />
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="auth-form">
          {formError && Object.keys(errors).length === 0 && (
            <div className="span-all">
              <Alert variant="error">{formError}</Alert>
            </div>
          )}

          <div className="span-all">
            <Input
              label={tx("New password", "كلمة المرور الجديدة")}
              name="password"
              type="password"
              autoComplete="new-password"
              value={values.password}
              onChange={handleChange}
              error={errors.password}
              hint={tx("8+ characters, upper, lower, number", "8 أحرف إنجليزية أو أكثر: كبير وصغير ورقم")}
              copyable
            />
          </div>

          <div className="span-all">
            <Input
              label={tx("Confirm password", "تأكيد كلمة المرور")}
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
              {tx("Reset password", "تغيير كلمة المرور")}
              <ArrowRightIcon size={16} />
            </Button>
          </div>
        </form>
      )}
    </AuthLayout>
  );
}
