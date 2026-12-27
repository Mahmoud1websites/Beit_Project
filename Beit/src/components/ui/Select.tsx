import { useId } from "react";
import { translateMessage } from "../../features/i18n/serverMessages";
import type { SelectHTMLAttributes } from "react";

type Option = { value: string; label: string };

type Props = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  options: Option[];
  error?: string | undefined;
};

export default function Select({ label, options, error, id, ...rest }: Props) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const messageId = `${selectId}-message`;

  return (
    <div className="ui-field">
      <label htmlFor={selectId} className="ui-label">
        {label}
      </label>
      <select
        id={selectId}
        className={`ui-input${error ? " ui-input--error" : ""}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? messageId : undefined}
        {...rest}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <p id={messageId} className="ui-field-error" role="alert">
          {translateMessage(error)}
        </p>
      )}
    </div>
  );
}
