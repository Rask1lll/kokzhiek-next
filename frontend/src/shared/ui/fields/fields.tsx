"use client";

import { useTranslations } from "next-intl";
import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { PiCaretDown, PiEye, PiEyeSlash, PiSpinnerGap, PiWarningCircle } from "react-icons/pi";
import { buttonClass } from "@/shared/ui/button";

const CONTROL =
  "h-12 w-full rounded-[10px] border bg-white px-4 text-base text-slate-900 outline-none transition-[border-color,box-shadow] placeholder:text-slate-500 focus:ring-3";

export const controlClass = (invalid = false, extra = "") =>
  `${CONTROL} ${extra} ${
    invalid
      ? "border-red-600 focus:ring-red-600/20"
      : "border-slate-400 hover:border-slate-500 focus:border-blue-700 focus:ring-blue-700/20"
  }`;

export const linkClass =
  "rounded-sm font-semibold text-blue-700 underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-blue-700/30";

type FieldProps = {
  label: string;
  hint?: string;
  error?: string;
  /** Под полем, например сложность пароля */
  below?: ReactNode;
};

type ControlProps = { id: string; "aria-invalid": boolean; "aria-describedby"?: string };

function Field({ label, hint, error, below, children }: FieldProps & {
  children: (props: ControlProps) => ReactNode;
}) {
  const id = useId();
  const message = error ?? hint;
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-slate-800">
        {label}
      </label>
      {children({
        id,
        "aria-invalid": Boolean(error),
        "aria-describedby": message ? `${id}-message` : undefined,
      })}
      {message && (
        <span
          id={`${id}-message`}
          className={`mt-1.5 block text-[13px] leading-snug ${error ? "text-red-700" : "text-slate-500"}`}
        >
          {message}
        </span>
      )}
      {below}
    </div>
  );
}

export function TextField({ label, hint, error, below, ...input }: FieldProps & ComponentProps<"input">) {
  return (
    <Field {...{ label, hint, error, below }}>
      {(control) => <input type="text" {...input} {...control} className={controlClass(Boolean(error))} />}
    </Field>
  );
}

export function PasswordField({ label, hint, error, below, ...input }: FieldProps & ComponentProps<"input">) {
  const [visible, setVisible] = useState(false);
  const t = useTranslations("auth");
  const Icon = visible ? PiEyeSlash : PiEye;
  return (
    <Field {...{ label, hint, error, below }}>
      {(control) => (
        <div className="relative">
          <input
            {...input}
            {...control}
            type={visible ? "text" : "password"}
            className={controlClass(Boolean(error), "pr-12")}
          />
          <button
            type="button"
            onClick={() => setVisible((prev) => !prev)}
            aria-label={t(visible ? "hidePassword" : "showPassword")}
            aria-pressed={visible}
            className="absolute inset-y-0 right-0 grid w-12 cursor-pointer place-items-center rounded-[10px] text-slate-500 outline-none transition-colors hover:text-slate-900 focus-visible:ring-3 focus-visible:ring-blue-700/30"
          >
            <Icon className="size-5" />
          </button>
        </div>
      )}
    </Field>
  );
}

export function TextareaField({ label, hint, error, ...area }: FieldProps & ComponentProps<"textarea">) {
  return (
    <Field {...{ label, hint, error }}>
      {(control) => (
        <textarea rows={4} {...area} {...control} className={controlClass(Boolean(error), "!h-auto resize-y py-3 leading-normal")} />
      )}
    </Field>
  );
}

/** Небольшой список для фильтров и таблиц */
export function CompactSelect({ className = "", children, ...select }: ComponentProps<"select">) {
  return (
    <span className={`relative inline-flex ${className}`}>
      <select
        {...select}
        className="h-10 w-full cursor-pointer appearance-none truncate rounded-[10px] border border-slate-300 bg-white pl-3.5 pr-9 text-sm outline-none transition-[border-color,box-shadow] hover:border-slate-400 focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20"
      >
        {children}
      </select>
      <PiCaretDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
    </span>
  );
}

/** Переключатель с пояснением */
export function SwitchField({ label, hint, ...input }: { label: string; hint?: string } & ComponentProps<"input">) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-6 py-4">
      <span>
        <span className="block text-base font-medium">{label}</span>
        {hint && <span className="mt-0.5 block text-sm text-slate-600">{hint}</span>}
      </span>
      <input {...input} type="checkbox" role="switch" className="peer sr-only" />
      <span className="relative h-7 w-12 shrink-0 rounded-full bg-slate-400 transition-colors after:absolute after:left-1 after:top-1 after:size-5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-blue-700 peer-checked:after:translate-x-5 peer-focus-visible:ring-3 peer-focus-visible:ring-blue-700/40" />
    </label>
  );
}

export function SelectField({ label, hint, error, children, ...select }: FieldProps & ComponentProps<"select">) {
  return (
    <Field {...{ label, hint, error }}>
      {(control) => (
        <div className="relative">
          <select
            {...select}
            {...control}
            className={controlClass(Boolean(error), "cursor-pointer appearance-none truncate pr-10")}
          >
            {children}
          </select>
          <PiCaretDown className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
        </div>
      )}
    </Field>
  );
}

export function CheckboxField({ label, error, ...input }: { label: string; error?: string } & ComponentProps<"input">) {
  const id = useId();
  return (
    <div>
      <label className="flex cursor-pointer items-start gap-3 text-sm leading-snug text-slate-700">
        <input
          {...input}
          type="checkbox"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-message` : undefined}
          className="mt-px size-[18px] shrink-0 cursor-pointer rounded accent-blue-700 outline-none focus-visible:ring-3 focus-visible:ring-blue-700/30"
        />
        {label}
      </label>
      {error && (
        <span id={`${id}-message`} className="mt-1.5 block text-[13px] leading-snug text-red-700">
          {error}
        </span>
      )}
    </div>
  );
}

export function SubmitButton({ loading, disabled, children }: { loading: boolean; disabled?: boolean; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={loading || disabled}
      aria-busy={loading}
      className={buttonClass("primary", "lg", "w-full")}
    >
      {loading && <PiSpinnerGap className="size-5 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function FormAlert({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <div role="alert" className="flex items-start gap-2.5 rounded-[10px] bg-red-50 px-4 py-3 text-red-800">
      <PiWarningCircle className="mt-px size-5 shrink-0" aria-hidden="true" />
      <span className="text-sm leading-snug">{children}</span>
    </div>
  );
}

export function FormHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-7">
      <h1 className="text-balance text-[32px] font-bold leading-tight tracking-[-0.02em]">{title}</h1>
      {children && <span className="mt-2 block text-base leading-normal text-slate-600">{children}</span>}
    </div>
  );
}
