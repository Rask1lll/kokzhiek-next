"use client";

import { formatDate } from "@/app/libs/formatDate";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { PiArrowLeft } from "react-icons/pi";
import { Column, Dombra, Shanyrak } from "@/app/components/mosaic/tiles";
import { Avatar, Badge, EmptyState, PageHeader } from "@/app/components/ui/bits";
import { buttonClass } from "@/app/components/ui/button";
import { useBookHistory } from "@/app/hooks/useBookHistory";
import type { HistoryEvent } from "@/app/services/book/bookHistoryApi";
import { useAlertStore } from "@/app/store/alertStore";
import { useModalWindowStore } from "@/app/store/modalWindowStore";
import RollbackModal from "./RollbackModal";

const PAGE = "mx-auto min-h-[calc(100dvh-64px)] max-w-[820px] px-5 py-6 sm:px-8 sm:py-8";

export function BookHistorySkeleton() {
  return (
    <main className={PAGE} aria-hidden="true">
      <div className="mt-14 h-9 w-72 animate-pulse rounded bg-slate-200" />
      <div className="mt-10 animate-pulse space-y-6">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-4">
            <div className="size-10 rounded-[10px] bg-slate-200" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-1/2 rounded bg-slate-200" />
              <div className="h-3.5 w-1/4 rounded bg-slate-200" />
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}

export default function BookHistoryClient() {
  const bookId = useSearchParams().get("book");
  const t = useTranslations("historyPage");
  const tBook = useTranslations("book");
  const tStatus = useTranslations("status");
  const tEdit = useTranslations("editBook");
  const locale = useLocale();
  const { addContent } = useModalWindowStore();
  const showAlert = useAlertStore((s) => s.showAlert);
  const { getEvents } = useBookHistory();
  /** null - ещё грузится, "error" - не загрузилось */
  const [events, setEvents] = useState<HistoryEvent[] | "error" | null>(null);

  const load = useCallback(async () => {
    if (!bookId) return;
    const response = await getEvents(bookId);
    setEvents(response?.success ? response.data : "error");
  }, [bookId, getEvents]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- состояние меняется после ответа сервера
    load();
  }, [load]);

  if (bookId && events === null) return <BookHistorySkeleton />;

  const dayOf = (iso: string) => formatDate(iso, locale);
  const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });

  const list = Array.isArray(events) ? events : [];
  const days: { day: string; events: HistoryEvent[] }[] = [];
  for (const event of list) {
    const day = dayOf(event.created_at);
    if (days.at(-1)?.day !== day) days.push({ day, events: [] });
    days.at(-1)!.events.push(event);
  }

  const askRestore = (event: HistoryEvent) =>
    addContent(
      <RollbackModal
        bookId={bookId ?? ""}
        eventId={event.id}
        date={`${dayOf(event.created_at)}, ${timeOf(event.created_at)}`}
        onDone={() => {
          showAlert(t("restored"), "success", 4000);
          load();
        }}
      />,
    );

  const emptyTitle = !bookId ? tBook("noBookId") : events === "error" ? t("error") : t("empty");

  return (
    <main className={PAGE}>
      <Link href={bookId ? `/books/book?book=${bookId}` : "/books"} className={buttonClass("ghost", "sm", "-ml-3.5 mb-5")}>
        <PiArrowLeft className="size-4.5" />
        {tEdit("backToBook")}
      </Link>
      <PageHeader title={t("title")}>{t("subtitle")}</PageHeader>

      {list.length === 0 && (
        <EmptyState
          title={emptyTitle}
          tiles={
            <>
              <Column x={0} y={0} />
              <Shanyrak x={1} y={0} />
              <Dombra x={2} y={0} />
            </>
          }
        >
          {events === "error" && (
            <button type="button" onClick={load} className={buttonClass("secondary")}>
              {t("retry")}
            </button>
          )}
        </EmptyState>
      )}

      {days.map(({ day, events: dayEvents }) => (
        <section key={day} className="mt-9">
          <h2 className="text-sm font-semibold text-slate-600">{day}</h2>
          <ol className="mt-2 divide-y divide-slate-200 border-y border-slate-200">
            {dayEvents.map((event) => (
              <li key={event.id} className="flex items-center gap-4 py-3.5">
                <Avatar id={event.user_id ?? 0} className="size-10" />
                <div className="min-w-0 flex-1">
                  <p className="text-base font-medium leading-snug">{(event.description ?? event.event_type)?.replace(/\b(draft|pending|published|archived)$/, (s) => tStatus(s))}</p>
                  <p className="mt-0.5 text-sm text-slate-600" title={event.user_email}>
                    {event.user_name ?? t("someone")}, {timeOf(event.created_at)}
                  </p>
                </div>
                {event === list[0] ? (
                  <Badge tone="mint">{t("current")}</Badge>
                ) : (
                  <button type="button" onClick={() => askRestore(event)} className={buttonClass("secondary", "sm")}>
                    {t("restore")}
                  </button>
                )}
              </li>
            ))}
          </ol>
        </section>
      ))}
    </main>
  );
}
