import { useEffect, useId, useRef, useState } from "react";
import type { InputHTMLAttributes } from "react";
import { CheckIcon, CopyIcon, EyeIcon, EyeOffIcon } from "./Icons";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string | undefined;
  hint?: string;
  copyable?: boolean; // password fields only: adds a "Copy password" button
};

// Copies text to the clipboard. Returns true when it worked.
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for browsers that block the clipboard API
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  }
}

export default function Input({
  label,
  error,
  hint,
  copyable = false,
  id,
  type = "text",
  className,
  ...rest
}: Props) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;

  const isPassword = type === "password";
  const [visible, setVisible] = useState(false); // is the password shown?
  const [copied, setCopied] = useState(false); // did the copy just work?
  const timer = useRef<number | undefined>(undefined);

  // Stop the "copied" timer if the field disappears
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const value = typeof rest.value === "string" ? rest.value : "";

  async function handleCopy() {
    if (!value) return;
    if (await copyText(value)) {
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1500);
    }
  }

  const inputClass = [
    "ui-input",
    error ? "ui-input--error" : "",
    isPassword ? (copyable ? "ui-input--icons-2" : "ui-input--icons-1") : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  const field = (
    <input
      id={inputId}
      type={isPassword && visible ? "text" : type}
      className={inputClass}
      aria-invalid={error ? true : undefined}
      aria-describedby={error || hint ? messageId : undefined}
      {...rest}
    />
  );

  return (
    <div className="ui-field">
      <label htmlFor={inputId} className="ui-label">
        {label}
      </label>

      {isPassword ? (
        <div className="ui-input-wrap">
          {field}
          <div className="ui-input-actions">
            {copyable && (
              <button
                type="button"
                className="ui-icon-btn"
                onClick={handleCopy}
                disabled={!value}
                aria-label="Copy password"
                title={copied ? "Copied" : "Copy password"}
              >
                {copied ? <CheckIcon /> : <CopyIcon />}
              </button>
            )}
            <button
              type="button"
              className="ui-icon-btn"
              onClick={() => setVisible((current) => !current)}
              aria-label={visible ? "Hide password" : "Show password"}
              aria-pressed={visible}
              title={visible ? "Hide password" : "Show password"}
            >
              {visible ? <EyeOffIcon /> : <EyeIcon />}
            </button>
          </div>
          <span className="sr-only" role="status">
            {copied ? "Password copied" : ""}
          </span>
        </div>
      ) : (
        field
      )}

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
