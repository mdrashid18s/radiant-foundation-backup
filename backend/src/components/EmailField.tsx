"use client";

import { useId, useState, type InputHTMLAttributes } from "react";
import { cleanEmail, emailError } from "@/lib/validation";

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
}

/** Look shared by the boxes on the sign-in screen. Add a border colour to FIELD_INPUT. */
export const FIELD_LABEL = "block mb-1.5 text-sm font-medium text-navy";
export const FIELD_INPUT =
  "w-full h-[46px] px-3.5 rounded-lg border bg-white text-base sm:text-[15px] text-navy placeholder:text-slate-400 outline-none transition-colors focus:border-gold focus:ring-2 focus:ring-gold/30";

/** Use this for every email box in the admin. */
export function EmailField({ label, value, onValueChange, id, ...rest }: Props) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const [left, setLeft] = useState(false);
  const error = left ? emailError(value) : undefined;

  return (
    <div>
      <label htmlFor={inputId} className={FIELD_LABEL}>
        {label}
      </label>
      <input
        autoComplete="email"
        {...rest}
        id={inputId}
        type="email"
        required
        value={value}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-error` : undefined}
        onChange={(e) => onValueChange(cleanEmail(e.target.value))}
        onBlur={() => setLeft(true)}
        className={`${FIELD_INPUT} ${error ? "border-rose-400" : "border-slate-300"}`}
      />
      {error && <p id={`${inputId}-error`} role="alert" className="mt-1.5 text-xs text-rose-700">{error}</p>}
    </div>
  );
}
