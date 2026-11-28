import type { InputHTMLAttributes, ReactNode, Ref, TextareaHTMLAttributes } from "react";

export const controlClass =
  "w-full rounded-xl bg-fill px-3.5 text-base text-ink sm:text-[15px] placeholder:text-faint outline-none transition-[background-color,box-shadow] duration-150 focus:bg-white focus:ring-2 focus:ring-gold/60 aria-[invalid=true]:bg-danger/[0.04] aria-[invalid=true]:ring-1 aria-[invalid=true]:ring-danger/40";

type FieldLabelProps = { htmlFor?: string; id?: string; required?: boolean; optional?: boolean; children: ReactNode };

export function FieldLabel({ htmlFor, id, required, optional, children }: FieldLabelProps) {
  return (
    <label htmlFor={htmlFor} id={id} className="flex items-center gap-1 px-0.5 text-[13px] font-medium text-muted">
      {children}
      {required ? (
        <span aria-hidden className="text-danger">
          *
        </span>
      ) : optional ? (
        <span className="text-[12px] font-normal text-faint">(optional)</span>
      ) : null}
    </label>
  );
}

export function FieldMessage({ id, error, hint }: { id: string; error?: string; hint?: ReactNode }) {
  if (error) {
    return (
      <p id={`${id}-error`} className="px-0.5 text-[12.5px] text-danger">
        {error}
      </p>
    );
  }
  return hint ? <p className="px-0.5 text-[12.5px] text-faint">{hint}</p> : null;
}

type FieldShellProps = {
  label: string;
  htmlFor: string;
  required?: boolean;
  optional?: boolean;
  error?: string;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
};

function FieldShell({ label, htmlFor, required, optional, error, hint, className = "", children }: FieldShellProps) {
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <FieldLabel htmlFor={htmlFor} required={required} optional={optional}>
        {label}
      </FieldLabel>
      {children}
      <FieldMessage id={htmlFor} error={error} hint={hint} />
    </div>
  );
}

type InputFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  id: string;
  error?: string;
  hint?: ReactNode;
  optional?: boolean;
  wrapperClassName?: string;
  ref?: Ref<HTMLInputElement>;
};

export function InputField({
  label,
  id,
  error,
  hint,
  required,
  optional,
  wrapperClassName,
  className = "",
  ...rest
}: InputFieldProps) {
  return (
    <FieldShell label={label} htmlFor={id} required={required} optional={optional} error={error} hint={hint} className={wrapperClassName}>
      <input
        id={id}
        required={required}
        enterKeyHint="next"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${controlClass} h-11 ${className}`}
        {...rest}
      />
    </FieldShell>
  );
}

type TextAreaFieldProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  id: string;
  error?: string;
  hint?: ReactNode;
  optional?: boolean;
  wrapperClassName?: string;
  ref?: Ref<HTMLTextAreaElement>;
};

export function TextAreaField({
  label,
  id,
  error,
  hint,
  required,
  optional,
  wrapperClassName,
  className = "",
  ...rest
}: TextAreaFieldProps) {
  return (
    <FieldShell label={label} htmlFor={id} required={required} optional={optional} error={error} hint={hint} className={wrapperClassName}>
      <textarea
        id={id}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${controlClass} resize-none py-3 leading-snug ${className}`}
        {...rest}
      />
    </FieldShell>
  );
}
