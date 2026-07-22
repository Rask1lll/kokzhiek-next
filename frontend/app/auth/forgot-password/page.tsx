"use client";

import {
  FormAlert,
  FormHeading,
  PasswordField,
  SubmitButton,
  TextField,
  controlClass,
  linkClass,
} from "@/app/components/ui/fields";
import { focusFirstInvalid, isEmail } from "@/app/components/auth/validation";
import PasswordStrengthIndicator from "@/app/components/PasswordStrengthIndicator/PasswordStrengthIndicator";
import {
  handleSendResetCode,
  handleResetPassword,
  handleVerifyResetCode,
} from "@/app/services/authorization/authApi";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { PiArrowLeft, PiCheckBold } from "react-icons/pi";
import { FormEvent, useState, useRef, useEffect, useCallback } from "react";

type Step = "email" | "code" | "password" | "success";

const STEPS: Step[] = ["email", "code", "password"];

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resendCountdown, setResendCountdown] = useState(0);
  const [resendLoading, setResendLoading] = useState(false);
  const codeInputsRef = useRef<(HTMLInputElement | null)[]>([]);
  const t = useTranslations("auth");
  const tCommon = useTranslations("common");

  // Countdown timer effect
  useEffect(() => {
    if (resendCountdown <= 0) return;

    const timer = setInterval(() => {
      setResendCountdown((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [resendCountdown]);

  // На шаге с кодом сразу ставим курсор в первую клетку
  useEffect(() => {
    if (step === "code") codeInputsRef.current[0]?.focus();
  }, [step]);

  const startResendCountdown = useCallback(() => {
    setResendCountdown(60);
  }, []);

  const handleResendCode = async () => {
    setResendLoading(true);
    setError("");

    try {
      const result = await handleSendResetCode(email);

      if (result.success) {
        startResendCountdown();
        setCode(["", "", "", "", "", ""]);
        codeInputsRef.current[0]?.focus();
      } else {
        setError(result.message || tCommon("error"));
      }
    } catch {
      setError(tCommon("error"));
    } finally {
      setResendLoading(false);
    }
  };

  const handleEmailSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!isEmail(email)) {
      setFieldErrors({ email: t("emailInvalid") });
      focusFirstInvalid(event.currentTarget);
      return;
    }

    setLoading(true);

    try {
      const result = await handleSendResetCode(email);

      if (result.success) {
        setStep("code");
        startResendCountdown();
      } else {
        setError(result.message || tCommon("error"));
      }
    } catch {
      setError(tCommon("error"));
    } finally {
      setLoading(false);
    }
  };

  const fillCode = (text: string) => {
    const digits = text.replace(/\D/g, "").slice(0, 6);
    if (!digits) return;
    setCode(Array.from({ length: 6 }, (_, i) => digits[i] ?? ""));
    codeInputsRef.current[Math.min(digits.length, 5)]?.focus();
  };

  const handleCodeChange = (index: number, value: string) => {
    // Телефон подставляет код из письма целиком в одну клетку
    if (value.length > 2) {
      fillCode(value);
      return;
    }

    if (value.length > 1) {
      value = value.slice(-1);
    }

    if (!/^\d*$/.test(value)) return;

    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);

    if (value && index < 5) {
      codeInputsRef.current[index + 1]?.focus();
    }
  };

  const handleCodeKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !code[index] && index > 0) {
      codeInputsRef.current[index - 1]?.focus();
    }
  };

  const handleCodePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    fillCode(e.clipboardData.getData("text"));
  };

  const handleCodeSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fullCode = code.join("");
    
    if (fullCode.length !== 6) {
      setError(t("enterFullCode"));
      return;
    }

    setError("");
    setLoading(true);

    try {
      const result = await handleVerifyResetCode(email, fullCode);

      if (result.success && result.token) {
        setResetToken(result.token);
        setStep("password");
      } else {
        setError(result.message || t("invalidCode"));
      }
    } catch {
      setError(tCommon("error"));
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const errors = {
      password: password.length < 8 ? t("passwordTooShort") : undefined,
      confirmPassword: password !== confirmPassword ? t("passwordsDoNotMatch") : undefined,
    };
    setFieldErrors(errors);
    if (errors.password || errors.confirmPassword) {
      focusFirstInvalid(event.currentTarget);
      return;
    }

    setLoading(true);

    try {
      const result = await handleResetPassword(
        email,
        resetToken,
        password,
        confirmPassword
      );

      if (result.success) {
        setStep("success");
      } else {
        setError(result.message || tCommon("error"));
      }
    } catch {
      setError(tCommon("error"));
    } finally {
      setLoading(false);
    }
  };

  if (step === "success") {
    return (
      <>
        <div className="mb-6 grid size-14 place-items-center rounded-[10px] bg-emerald-700 text-white">
          <PiCheckBold className="size-7" aria-hidden="true" />
        </div>
        <FormHeading title={t("passwordResetSuccess")}>
          {t("passwordResetSuccessDescription")}
        </FormHeading>
        <Link
          href="/auth/login"
          className="flex h-12 w-full items-center justify-center rounded-[10px] bg-blue-700 text-base font-semibold text-white outline-none transition-colors hover:bg-blue-800 focus-visible:ring-3 focus-visible:ring-blue-700/40 focus-visible:ring-offset-2"
        >
          {t("login")}
        </Link>
      </>
    );
  }

  const current = STEPS.indexOf(step) + 1;

  return (
    <>
      <div className="mb-6 flex items-center gap-4">
        <span className="whitespace-nowrap text-sm font-medium text-slate-600">
          {t("stepOf", { current, total: STEPS.length })}
        </span>
        <div className="flex flex-1 gap-1.5" aria-hidden="true">
          {STEPS.map((name, index) => (
            <span
              key={name}
              className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${
                index < current ? "bg-blue-700" : "bg-slate-200"
              }`}
            />
          ))}
        </div>
      </div>

      {step === "email" && (
        <>
          <FormHeading title={t("forgotPasswordTitle")}>
            {t("forgotPasswordDescription")}
          </FormHeading>
          <form className="space-y-5" onSubmit={handleEmailSubmit} noValidate>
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
                setFieldErrors({});
              }}
            />
            <SubmitButton loading={loading}>{t("sendCode")}</SubmitButton>
          </form>
        </>
      )}

      {step === "code" && (
        <>
          <FormHeading title={t("enterCode")}>
            {t("codeSentTo")}{" "}
            <span className="break-all font-semibold text-slate-900">{email}</span>
          </FormHeading>
          <form className="space-y-5" onSubmit={handleCodeSubmit} noValidate>
            <FormAlert>{error}</FormAlert>
            <div className="grid grid-cols-6 gap-2 sm:gap-3" onPaste={handleCodePaste}>
              {code.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => { codeInputsRef.current[index] = el; }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  aria-label={t("codeDigit", { index: index + 1 })}
                  value={digit}
                  onChange={(e) => handleCodeChange(index, e.target.value)}
                  onKeyDown={(e) => handleCodeKeyDown(index, e)}
                  onFocus={(e) => e.target.select()}
                  className={controlClass(false, "h-14 px-0 text-center text-2xl font-semibold tabular-nums")}
                />
              ))}
            </div>
            <SubmitButton loading={loading} disabled={code.join("").length !== 6}>
              {t("verifyCode")}
            </SubmitButton>
          </form>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 text-sm">
            <button
              type="button"
              onClick={() => { setStep("email"); setError(""); }}
              className={`${linkClass} cursor-pointer`}
            >
              {t("changeEmail")}
            </button>
            {resendCountdown > 0 ? (
              <span className="tabular-nums text-slate-600">
                {t("resendCodeIn", { seconds: resendCountdown })}
              </span>
            ) : (
              <button
                type="button"
                onClick={handleResendCode}
                disabled={resendLoading}
                className={`${linkClass} cursor-pointer`}
              >
                {resendLoading ? tCommon("loading") : t("resendCode")}
              </button>
            )}
          </div>
        </>
      )}

      {step === "password" && (
        <>
          <FormHeading title={t("resetPasswordTitle")}>
            {t("resetPasswordDescription")}
          </FormHeading>
          <form className="space-y-5" onSubmit={handlePasswordSubmit} noValidate>
            <FormAlert>{error}</FormAlert>
            <PasswordField
              label={t("newPassword")}
              name="password"
              autoComplete="new-password"
              value={password}
              error={fieldErrors.password}
              hint={password ? undefined : t("passwordHint")}
              below={<PasswordStrengthIndicator password={password} />}
              onChange={(e) => {
                setPassword(e.target.value);
                setFieldErrors({});
              }}
            />
            <PasswordField
              label={t("confirmPassword")}
              name="password_confirmation"
              autoComplete="new-password"
              value={confirmPassword}
              error={fieldErrors.confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                setFieldErrors({});
              }}
            />
            <SubmitButton loading={loading}>{t("resetPassword")}</SubmitButton>
          </form>
        </>
      )}

      <Link
        href="/auth/login"
        className={`${linkClass} mt-8 inline-flex items-center gap-2 self-center text-[15px]`}
      >
        <PiArrowLeft className="size-4" aria-hidden="true" />
        {t("backToLogin")}
      </Link>
    </>
  );
}
