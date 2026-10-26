"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { PiX } from "react-icons/pi";
import { buttonClass } from "@/shared/ui/button";

const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

/** Затемнение, крестик, Esc и удержание фокуса. На телефоне окно выезжает снизу. */
export function Backdrop({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const t = useTranslations("common");
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const box = ref.current;
    if (box && !box.contains(opener)) box.focus();

    const onKey = (e: KeyboardEvent) => {
      // Если окон два, слушает только верхнее
      if ([...document.querySelectorAll("[role=dialog]")].at(-1) !== box) return;
      if (e.key === "Escape") close.current();
      if (e.key !== "Tab" || !box) return;
      const items = [...box.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent);
      const first = items[0];
      const last = items[items.length - 1];
      const now = document.activeElement;
      if (e.shiftKey && (now === first || now === box)) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && now === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      opener?.focus?.();
    };
  }, []);

  // Внутри карусели или блока со сдвигом fixed считался бы от них, поэтому окно уходит в body
  return createPortal(
    <div
      className="fixed inset-0 z-[200] flex items-end justify-center bg-ink/50 sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div ref={ref} role="dialog" aria-modal="true" tabIndex={-1} className="relative w-full outline-none sm:w-auto">
        {children}
        <button
          type="button"
          onClick={onClose}
          aria-label={t("close")}
          className={buttonClass("ghost", "icon", "absolute right-4 top-4")}
        >
          <PiX />
        </button>
      </div>
    </div>,
    document.body
  );
}

type CardProps = {
  title: ReactNode;
  subtitle?: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
  children?: ReactNode;
};

/** Белая карточка окна: заголовок и кнопки на месте, прокручивается только середина */
export function DialogCard({ title, subtitle, footer, wide, children }: CardProps) {
  return (
    <div
      className={`flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-float sm:max-h-[86dvh] sm:rounded-2xl ${
        wide ? "sm:w-[min(820px,94vw)]" : "sm:w-[min(480px,94vw)]"
      }`}
    >
      <div className="px-6 pb-4 pr-16 pt-5">
        <h2 className="text-xl font-semibold leading-snug tracking-tight">{title}</h2>
        {subtitle && <p className="mt-1 text-sm leading-relaxed text-slate-600">{subtitle}</p>}
      </div>
      <div className="flex-1 overflow-y-auto px-6 pb-6 pt-1">{children}</div>
      {footer && (
        <div className="flex flex-col-reverse gap-3 border-t border-slate-200 px-6 py-4 sm:flex-row sm:justify-end">
          {footer}
        </div>
      )}
    </div>
  );
}

/** Отдельное окно, которым управляет сама страница */
export function Dialog({ onClose, ...card }: CardProps & { onClose: () => void }) {
  return (
    <Backdrop onClose={onClose}>
      <DialogCard {...card} />
    </Backdrop>
  );
}
