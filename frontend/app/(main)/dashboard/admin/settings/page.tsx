"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { getAuthHeaders } from "@/app/libs/auth";
import { PageHeader } from "@/app/components/ui/bits";
import { buttonClass } from "@/app/components/ui/button";
import { TableSkeleton } from "@/app/components/ui/DataTable";
import { SelectField, SwitchField, TextareaField, TextField } from "@/app/components/ui/fields";
import { showError } from "@/app/libs/dialogs";
import { PiCheck } from "react-icons/pi";

type Settings = {
  site_name: string;
  site_description: string;
  registration_enabled: boolean;
  require_registration_key: boolean;
  default_user_role: string;
  max_books_per_user: number;
  max_chapters_per_book: number;
};

const DEFAULT_SETTINGS: Settings = {
  site_name: "Көкжиек",
  site_description: "Образовательная платформа",
  registration_enabled: true,
  require_registration_key: false,
  default_user_role: "student",
  max_books_per_user: 10,
  max_chapters_per_book: 50,
};

export default function SettingsPage() {
  const t = useTranslations("adminSettingsPage");
  const tRoles = useTranslations("membersPage");
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_SERVER_URL}/api/v1/settings`,
          {
            headers: getAuthHeaders(),
          }
        );
        const data = await res.json();
        if (res.ok && data.data) {
          setSettings({ ...DEFAULT_SETTINGS, ...data.data });
        }
      } catch {
        console.error("Failed to fetch settings");
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_SERVER_URL}/api/v1/settings`,
        {
          method: "PUT",
          headers: getAuthHeaders(),
          body: JSON.stringify(settings),
        }
      );

      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      } else {
        showError(t("saveError"));
      }
    } catch {
      showError(t("saveError"));
    } finally {
      setSaving(false);
    }
  };

  const updateSetting = <K extends keyof Settings>(
    key: K,
    value: Settings[K]
  ) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const numberField = (key: "max_books_per_user" | "max_chapters_per_book", label: string, max: number) => (
    <TextField
      type="number"
      label={label}
      min={1}
      max={max}
      // Пустое поле можно стереть и набрать заново, границы проверяются при выходе из него
      value={settings[key] || ""}
      onChange={(e) => updateSetting(key, parseInt(e.target.value) || 0)}
      onBlur={() => updateSetting(key, Math.min(max, settings[key] || DEFAULT_SETTINGS[key]))}
    />
  );

  return (
    <div className="max-w-2xl">
      <PageHeader title={t("title")} />

      {loading ? (
        <div className="mt-8">
          <TableSkeleton />
        </div>
      ) : (
        <form
          className="mt-8 space-y-10"
          onSubmit={(e) => {
            e.preventDefault();
            handleSave();
          }}
        >
          <section className="space-y-5">
            <h2 className="text-xl font-semibold">{t("mainSettings")}</h2>
            <TextField
              label={t("siteName")}
              value={settings.site_name}
              onChange={(e) => updateSetting("site_name", e.target.value)}
            />
            <TextareaField
              label={t("siteDescription")}
              rows={3}
              value={settings.site_description}
              onChange={(e) => updateSetting("site_description", e.target.value)}
            />
          </section>

          <section>
            <h2 className="text-xl font-semibold">{t("registration")}</h2>
            <div className="mb-4 mt-1 divide-y divide-slate-200">
              <SwitchField
                label={t("registrationOpen")}
                hint={t("registrationOpenDesc")}
                checked={settings.registration_enabled}
                onChange={(e) => updateSetting("registration_enabled", e.target.checked)}
              />
              <SwitchField
                label={t("requireKey")}
                hint={t("requireKeyDesc")}
                checked={settings.require_registration_key}
                onChange={(e) => updateSetting("require_registration_key", e.target.checked)}
              />
            </div>
            <SelectField
              label={t("defaultRole")}
              value={settings.default_user_role}
              onChange={(e) => updateSetting("default_user_role", e.target.value)}
            >
              <option value="student">{tRoles("student")}</option>
              <option value="teacher">{tRoles("teacher")}</option>
            </SelectField>
          </section>

          <section className="space-y-5">
            <h2 className="text-xl font-semibold">{t("limits")}</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              {numberField("max_books_per_user", t("maxBooksPerUser"), 100)}
              {numberField("max_chapters_per_book", t("maxChaptersPerBook"), 200)}
            </div>
          </section>

          <div className="sticky bottom-0 -mx-4 border-t border-slate-200 bg-white px-4 py-4 sm:mx-0 sm:px-0">
            <button type="submit" disabled={saving} className={buttonClass("primary", "md", "w-full sm:w-auto")}>
              {saved && <PiCheck className="size-5" />}
              {t(saved ? "saved" : saving ? "saving" : "save")}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
