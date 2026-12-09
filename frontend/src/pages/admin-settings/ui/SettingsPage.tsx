"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { PiCheck } from "react-icons/pi";
import { showError } from "@/shared/lib/dialogs";
import { buttonClass } from "@/shared/ui/button";
import { TableSkeleton } from "@/shared/ui/data-table";
import { SelectField, SwitchField, TextareaField, TextField } from "@/shared/ui/fields";
import { PageHeader } from "@/shared/ui/page-header";
import { getSettings, saveSettings, type Settings } from "../api/settingsApi";

const DEFAULT_SETTINGS: Settings = {
  site_name: "Көкжиек",
  site_description: "Образовательная платформа",
  registration_enabled: true,
  require_registration_key: false,
  default_user_role: "student",
  max_books_per_user: 10,
  max_chapters_per_book: 50,
};

export function SettingsPage() {
  const t = useTranslations("adminSettingsPage");
  const tRoles = useTranslations("membersPage");
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getSettings().then((result) => {
      if (result.success) setSettings({ ...DEFAULT_SETTINGS, ...result.data });
      setLoading(false);
    });
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    const { success } = await saveSettings(settings);
    setSaving(false);

    if (success) {
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } else {
      showError(t("saveError"));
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
