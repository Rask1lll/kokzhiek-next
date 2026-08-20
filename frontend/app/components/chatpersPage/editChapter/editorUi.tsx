"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { PiTrash, PiUploadSimple } from "react-icons/pi";
import { buttonClass } from "@/app/components/ui/button";
import { DialogCard } from "@/app/components/ui/Dialog";

/** Строка меню блока или виджета */
export function MenuItem({ icon, danger, children, ...button }: { icon: ReactNode; danger?: boolean } & ComponentProps<"button">) {
  return (
    <button
      type="button"
      {...button}
      className={`flex min-h-10 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[15px] transition-colors disabled:opacity-50 [&>svg]:size-4.5 [&>svg]:shrink-0 ${
        danger ? "text-red-700 hover:bg-red-50" : "text-slate-800 hover:bg-slate-100 [&>svg]:text-slate-500"
      }`}
    >
      {icon}
      {children}
    </button>
  );
}

export const menuClass =
  "absolute right-0 top-full z-[100] mt-1.5 max-h-[min(70vh,560px)] overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white p-1.5 shadow-float";

/** Маленькое число с подписью, для отступов и рамок */
export function NumberInput({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="block text-[13px] text-slate-600">
      {label}
      <input
        type="number"
        min="0"
        value={value}
        onChange={(e) => onChange(Math.max(0, Number(e.target.value)))}
        className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900 outline-none focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20"
      />
    </label>
  );
}

/** Выбор любого цвета. Пока водят по палитре, наружу уходит только последнее значение */
export function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const change = useRef(onChange);
  useEffect(() => {
    change.current = onChange;
  });
  useEffect(() => {
    if (draft === null) return;
    const timer = setTimeout(() => {
      change.current(draft);
      setDraft(null);
    }, 350);
    return () => clearTimeout(timer);
  }, [draft]);

  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
      <input
        type="color"
        value={draft ?? value}
        onChange={(e) => setDraft(e.target.value)}
        className="h-9 w-12 shrink-0 cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
      />
      {label}
    </label>
  );
}

export function Swatch({ color, active, label, onClick }: { color: string; active: boolean; label?: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label || color}
      aria-pressed={active}
      // Пустое значение - «без цвета», его видно по косой черте
      style={color ? { backgroundColor: color } : { background: "linear-gradient(to top right, #fff 47%, #94a3b8 47%, #94a3b8 53%, #fff 53%)" }}
      className={`size-9 rounded-lg border transition-shadow ${
        active ? "border-white ring-2 ring-blue-700" : "border-slate-300 hover:ring-2 hover:ring-slate-300"
      }`}
    />
  );
}

export function FileButton({ onFile, accept = "image/*", busy, children }: {
  onFile: (file: File) => void;
  accept?: string;
  busy?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const t = useTranslations("editorUi");
  return (
    <>
      <button type="button" disabled={busy} onClick={() => ref.current?.click()} className={buttonClass("secondary")}>
        <PiUploadSimple className="size-4.5" />
        {busy ? t("uploading") : children}
      </button>
      <input
        ref={ref}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
          e.target.value = "";
        }}
      />
    </>
  );
}

export function RemoveButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className={buttonClass("dangerGhost", "sm")}>
      <PiTrash className="size-4" />
      {children}
    </button>
  );
}

/** Несколько вариантов в ряд, выбран один */
export function Segmented<T extends string>({ label, value, options, onChange }: {
  label: string;
  value?: string;
  options: { key: T; label: string }[];
  onChange: (key: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-slate-800">{label}</legend>
      <div className="flex gap-1 rounded-[10px] bg-slate-100 p-1">
        {options.map((option) => (
          <button
            key={option.key}
            type="button"
            aria-pressed={value === option.key}
            onClick={() => onChange(option.key)}
            className={`min-h-9 flex-1 rounded-lg px-3 text-sm font-semibold transition-colors ${
              value === option.key ? "bg-white text-blue-700 shadow-[0_1px_2px_rgb(15_27_61/0.15)]" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function SettingsLoading({ title }: { title: string }) {
  return (
    <DialogCard title={title}>
      <div className="h-24 animate-pulse rounded-xl bg-slate-200" />
    </DialogCard>
  );
}

/** Окно «Условный знак»: одно и то же для виджетов и заданий */
export function SignPanel({ url, size, mode, busy, onUpload, onRemove, onSize, onMode }: {
  url?: string | null;
  size: string;
  mode?: string;
  busy?: boolean;
  onUpload: (file: File) => void;
  onRemove: () => void;
  onSize: (size: string) => void;
  onMode: (mode: "inline" | "absolute") => void;
}) {
  const t = useTranslations("editorUi");
  return (
    <DialogCard title={t("signTitle")} subtitle={t("signHint")}>
      <div className="flex flex-wrap items-center gap-4">
        {url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" className="size-16 rounded-xl border border-slate-200 object-contain p-1" />
        )}
        <FileButton onFile={onUpload} busy={busy}>
          {t(url ? "replace" : "upload")}
        </FileButton>
        {url && <RemoveButton onClick={onRemove}>{t("remove")}</RemoveButton>}
      </div>
      {url && (
        <div className="mt-6 space-y-5">
          <Segmented
            label={t("size")}
            value={size}
            onChange={onSize}
            options={["sm", "md", "lg", "xl"].map((key) => ({ key, label: { sm: "S", md: "M", lg: "L", xl: "XL" }[key]! }))}
          />
          <Segmented
            label={t("place")}
            value={mode}
            onChange={onMode}
            options={[
              { key: "absolute", label: t("placeLeft") },
              { key: "inline", label: t("placeInline") },
            ]}
          />
        </div>
      )}
    </DialogCard>
  );
}

/** Первая строка любого задания: что сделать ученику */
export function QuestionField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const t = useTranslations("taskEditor");
  return (
    <label className="block pr-12">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{t("questionLabel")}</span>
      <input
        spellCheck
        type="text"
        placeholder={t("questionPlaceholder")}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-12 w-full rounded-[10px] border border-slate-300 bg-white px-4 text-lg font-semibold outline-none transition-[border-color,box-shadow] placeholder:font-normal placeholder:text-slate-500 focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20"
      />
    </label>
  );
}
