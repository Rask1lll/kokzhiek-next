"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  CheckboxField,
  FormAlert,
  FormHeading,
  PasswordField,
  SelectField,
  SubmitButton,
  TextField,
  linkClass,
} from "@/app/components/ui/fields";
import { focusFirstInvalid, isEmail } from "@/app/components/auth/validation";
import PasswordStrengthIndicator from "@/app/components/PasswordStrengthIndicator/PasswordStrengthIndicator";
import { getHeaders, setToken } from "@/app/libs/auth";

const EMPTY = {
  name: "",
  surname: "",
  email: "",
  password: "",
  password_confirmation: "",
  activation_key: "",
  publisher: "",
};

// Имена полей совпадают с теми, что бэк присылает в errors
type Errors = Partial<Record<keyof typeof EMPTY | "terms", string[]>>;

export default function RegisterPage() {
  const router = useRouter();
  const t = useTranslations("auth");
  const tCommon = useTranslations("common");
  const [values, setValues] = useState(EMPTY);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Errors>({});

  const bind = (field: keyof typeof EMPTY) => ({
    name: field,
    value: values[field],
    error: fieldErrors[field]?.[0],
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const { value } = event.target;
      setValues((prev) => ({ ...prev, [field]: value }));
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    },
  });

  const validate = (): Errors => {
    const errors: Errors = {};
    if (!values.name.trim()) errors.name = [t("nameRequired")];
    if (!isEmail(values.email)) errors.email = [t("emailInvalid")];
    if (values.password.length < 8) errors.password = [t("passwordTooShort")];
    if (values.password !== values.password_confirmation) {
      errors.password_confirmation = [t("passwordsDoNotMatch")];
    }
    if (!acceptTerms) errors.terms = [t("termsRequired")];
    return errors;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setError("");

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      focusFirstInvalid(form);
      return;
    }

    setLoading(true);
    try {
      const activationKey = values.activation_key.trim();
      const response = await fetch(`${process.env.NEXT_PUBLIC_SERVER_URL}/api/v1/register`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          // У бэка одно поле для имени, фамилию отдельно он не хранит
          name: `${values.name.trim()} ${values.surname.trim()}`.trim(),
          email: values.email.trim(),
          password: values.password,
          password_confirmation: values.password_confirmation,
          ...(activationKey && { activation_key: activationKey }),
        }),
      });
      const result = await response.json();

      if (response.ok) {
        setToken(result.data.token);
        router.push("/books");
        return;
      }
      const errors: Errors = result.errors ?? {};
      setFieldErrors(errors);
      if (Object.keys(errors).some((field) => field in EMPTY)) {
        focusFirstInvalid(form); // причина уже написана под полем
      } else {
        setError(result.message || tCommon("error"));
      }
    } catch (e) {
      console.error(e);
      setError(tCommon("error"));
    }
    setLoading(false);
  };

  return (
    <>
      <FormHeading title={t("register")}>{t("registerSubtitle")}</FormHeading>

      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <FormAlert>{error}</FormAlert>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField label={t("name")} autoComplete="given-name" {...bind("name")} />
          <TextField label={t("surname")} autoComplete="family-name" {...bind("surname")} />
        </div>

        <TextField
          label={t("email")}
          type="email"
          autoComplete="email"
          placeholder="name@example.com"
          {...bind("email")}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <PasswordField
            label={t("password")}
            autoComplete="new-password"
            hint={values.password ? undefined : t("passwordHint")}
            below={<PasswordStrengthIndicator password={values.password} />}
            {...bind("password")}
          />
          <PasswordField
            label={t("confirmPassword")}
            autoComplete="new-password"
            {...bind("password_confirmation")}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField
            label={t("registrationKey")}
            hint={t("keyHint")}
            autoComplete="off"
            spellCheck={false}
            {...bind("activation_key")}
          />
          <SelectField label={t("publisher")} hint={t("notRequired")} {...bind("publisher")}>
            <option value="">{t("selectPublisher")}</option>
            <option value="1">Атамұра</option>
            <option value="2">Мектеп</option>
            <option value="3">Алматыкітап баспасы</option>
          </SelectField>
        </div>

        <div className="py-1">
          <CheckboxField
            label={t("acceptTerms")}
            checked={acceptTerms}
            error={fieldErrors.terms?.[0]}
            onChange={(e) => {
              setAcceptTerms(e.target.checked);
              setFieldErrors((prev) => ({ ...prev, terms: undefined }));
            }}
          />
        </div>

        <SubmitButton loading={loading}>{t("createAccount")}</SubmitButton>
      </form>

      <span className="mt-7 text-center text-[15px] text-slate-600">
        {t("hasAccount")}{" "}
        <Link href="/auth/login" className={linkClass}>
          {t("login")}
        </Link>
      </span>
    </>
  );
}
