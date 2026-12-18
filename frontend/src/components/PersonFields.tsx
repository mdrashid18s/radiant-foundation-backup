"use client";

import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { cleanEmail, cleanMobile, cleanName, emailError, mobileError, nameError } from "@/lib/validation";

// Use these for every name, mobile and email box. They drop characters that are not allowed as the
// person types, and show the rule's message once the field is left. An `error` from the form wins.

interface PersonFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  error?: string;
  labelClassName?: string;
  inputClassName?: string;
  /** Shown inside the box, on the right. */
  trailing?: ReactNode;
}

type Rule = {
  clean: (v: string) => string;
  check: (v: string, lang: "en" | "hi", required: boolean) => string | undefined;
  input: InputHTMLAttributes<HTMLInputElement>;
};

function PersonField({
  rule,
  label,
  value,
  onValueChange,
  error,
  id,
  required = true,
  onBlur,
  className,
  labelClassName = "field-label",
  inputClassName = "field-input",
  trailing,
  ...rest
}: PersonFieldProps & { rule: Rule }) {
  const { lang } = useLanguage();
  const autoId = useId();
  const [left, setLeft] = useState(false);
  const inputId = id ?? autoId;
  const shown = error || (left ? rule.check(value, lang, required) : undefined);

  return (
    <div className={className}>
      <label htmlFor={inputId} className={labelClassName}>{label}</label>
      <div className="relative">
        <input
          {...rule.input}
          {...rest}
          id={inputId}
          className={inputClassName}
          value={value}
          aria-required={required}
          aria-invalid={Boolean(shown)}
          aria-describedby={shown ? `${inputId}-error` : undefined}
          onChange={(e) => onValueChange(rule.clean(e.target.value))}
          onBlur={(e) => {
            setLeft(true);
            if (value !== value.trim()) onValueChange(value.trim());
            onBlur?.(e);
          }}
        />
        {trailing}
      </div>
      {shown && <p id={`${inputId}-error`} className="field-error" role="alert">{shown}</p>}
    </div>
  );
}

const nameRule: Rule = { clean: cleanName, check: nameError, input: { type: "text", autoComplete: "name" } };
const mobileRule: Rule = {
  clean: cleanMobile,
  check: mobileError,
  input: { type: "tel", inputMode: "numeric", autoComplete: "tel-national" },
};
const emailRule: Rule = { clean: cleanEmail, check: emailError, input: { type: "email", autoComplete: "email" } };

export const NameField = (props: PersonFieldProps) => <PersonField {...props} rule={nameRule} />;
export const MobileField = (props: PersonFieldProps) => <PersonField {...props} rule={mobileRule} />;
export const EmailField = (props: PersonFieldProps) => <PersonField {...props} rule={emailRule} />;
