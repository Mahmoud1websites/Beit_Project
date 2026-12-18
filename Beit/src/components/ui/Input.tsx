import { useId } from "react";
import type { InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string | undefined;
  hint?: string;
};

export default function Input({ label, error, hint, id, ...rest }: Props) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;

  return (
    <div className="ui-field">
      <label htmlFor={inputId} className="ui-label">
        {label}
      </label>
      <input
        id={inputId}
        className={`ui-input${error ? " ui-input--error" : ""}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? messageId : undefined}
        {...rest}
      />
      {error ? (
        <p id={messageId} className="ui-field-error" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className="ui-field-hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
