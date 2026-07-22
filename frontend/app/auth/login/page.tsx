"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  CheckboxField,
  FormAlert,
  FormHeading,
  PasswordField,
  SubmitButton,
  TextField,
  linkClass,
} from "@/app/components/ui/fields";
import { focusFirstInvalid, isEmail } from "@/app/components/auth/validation";
import { getHeaders, setToken } from "@/app/libs/auth";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const router = useRouter();
  const t = useTranslations("auth");
  const tCommon = useTranslations("common");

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
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_SERVER_URL}/api/v1/login`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const result = await response.json();

      if (response.ok && !result.message && result.data?.token) {
        setToken(result.data.token, rememberMe);
        router.push("/books");
        return;
      }
      setError(result.message || result.errors?.email?.[0] || t("invalidCredentials"));
    } catch (e) {
      console.error(e);
      setError(tCommon("error"));
    }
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
