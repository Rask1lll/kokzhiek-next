"use client";

import { useTranslations } from "next-intl";
import { Badge, type Tone } from "@/shared/ui/badge";
import type { BookStatus } from "../model/types";

const STATUS_TONE: Record<BookStatus, Tone> = {
  draft: "neutral",
  pending: "sun",
  published: "leaf",
  archived: "outline",
};

export function StatusBadge({ status }: { status: BookStatus }) {
  const t = useTranslations("status");
  return <Badge tone={STATUS_TONE[status]}>{t(status)}</Badge>;
}
