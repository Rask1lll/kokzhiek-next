"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { setToken } from "@/shared/api";
import { focusFirstInvalid, isEmail } from "@/shared/lib/form";
import { CheckboxField, FormAlert, FormHeading, linkClass, PasswordField, SubmitButton, TextField } from "@/shared/ui/fields";
import { login } from "../api/loginApi";

export function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const router = useRouter();
  const t = useTranslations("auth");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const errors = {
      email: isEmail(email) ? undefined : t("emailInvalid"),
      password: password ? undefined : t("passwordRequired"),
    };
    setFieldErrors(errors);
    if (errors.email || errors.password) {
      focusFirstInvalid(event.currentTarget);
      return;
    }

    setLoading(true);
    const result = await login(email.trim(), password);
    if (result.success) {
      setToken(result.data.token, rememberMe);
      router.push("/books");
      return;
    }
    setError(result.message);
    setLoading(false);
  };

  return (
    <>
      <FormHeading title={t("login")}>{t("loginSubtitle")}</FormHeading>

      <form className="space-y-5" onSubmit={handleSubmit} noValidate>
        <FormAlert>{error}</FormAlert>

        <TextField
          label={t("email")}
          name="email"
          type="email"
          autoComplete="email"
          placeholder="name@example.com"
          value={email}
          error={fieldErrors.email}
          onChange={(e) => {
            setEmail(e.target.value);
            setFieldErrors((prev) => ({ ...prev, email: undefined }));
          }}
        />

        <PasswordField
          label={t("password")}
          name="password"
          autoComplete="current-password"
          value={password}
          error={fieldErrors.password}
          onChange={(e) => {
            setPassword(e.target.value);
            setFieldErrors((prev) => ({ ...prev, password: undefined }));
          }}
        />

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <CheckboxField
            label={t("rememberMe")}
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
          />
          <Link href="/auth/forgot-password" className={`${linkClass} text-sm`}>
            {t("forgotPassword")}
          </Link>
        </div>

        <SubmitButton loading={loading}>{t("login")}</SubmitButton>
      </form>

      <span className="mt-7 text-center text-[15px] text-slate-600">
        {t("noAccount")}{" "}
        <Link href="/auth/registration" className={linkClass}>
          {t("createAccount")}
        </Link>
      </span>
    </>
  );
}
