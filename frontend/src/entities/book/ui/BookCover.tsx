import Image from "next/image";
import { C, subjectTile } from "@/shared/ui/mosaic";
import styles from "./book.module.css";

type BookCoverProps = {
  title: string;
  coverUrl?: string | null;
  subject?: string;
  /** Обложку сейчас собирают: новый знак предмета появляется с поворотом */
  live?: boolean;
  className?: string;
};

const INK_ON = { text: C.ink };
const WHITE_ON = { text: C.white };

/** Полоса с названием: не совпадает с фоном плитки предмета */
const BANDS: Record<string, { bg: string; text: string }> = {
  kazakh_language: { bg: C.blue, ...WHITE_ON },
  kazakh_literature: { bg: C.coral, ...INK_ON },
  russian_language: { bg: C.blue, ...WHITE_ON },
  russian_literature: { bg: C.ink, ...WHITE_ON },
  english: { bg: C.ink, ...WHITE_ON },
  mathematics: { bg: C.coral, ...INK_ON },
  algebra: { bg: C.sun, ...INK_ON },
  geometry: { bg: C.ink, ...WHITE_ON },
  informatics: { bg: C.leaf, ...WHITE_ON },
  physics: { bg: C.blue, ...WHITE_ON },
  chemistry: { bg: C.ink, ...WHITE_ON },
  biology: { bg: C.sun, ...INK_ON },
  geography: { bg: C.leaf, ...WHITE_ON },
  natural_science: { bg: C.leaf, ...WHITE_ON },
  history_kz: { bg: C.blue, ...WHITE_ON },
  world_history: { bg: C.ink, ...WHITE_ON },
  self_knowledge: { bg: C.coral, ...INK_ON },
  art: { bg: C.mint, ...INK_ON },
  music: { bg: C.ink, ...WHITE_ON },
};

/** Обложка 3:4 с корешком. Нет своей картинки - название сверху и один знак предмета. */
export function BookCover({ title, coverUrl, subject, live, className = "" }: BookCoverProps) {
  const band = BANDS[subject ?? ""] ?? { bg: C.blue, ...WHITE_ON };
  const size = title.length > 30 ? 7 : title.length > 14 ? 9 : 11.4;
  return (
    <div
      className={`book-cover @container relative aspect-[3/4] overflow-hidden bg-ice ${className}`}
      {...(coverUrl ? {} : { role: "img", "aria-label": title, style: { background: band.bg } })}
    >
      {coverUrl ? (
        <Image
          src={coverUrl}
          alt={title}
          fill
          sizes="(max-width: 640px) 50vw, 280px"
          className="object-cover"
          unoptimized={process.env.NODE_ENV === "development" || coverUrl.startsWith("blob:")}
        />
      ) : (
        <>
          <svg viewBox="0 0 100 100" className="absolute -inset-x-px -bottom-px w-[calc(100%+2px)] max-w-none" aria-hidden="true">
            <g key={live ? subject : 0} className={live ? styles.flip : ""}>
              {subjectTile(subject, { x: 0, y: 0 })}
            </g>
          </svg>
          <span
            aria-hidden="true"
            style={{ color: band.text, fontSize: `${size}cqw` }}
            className="absolute inset-x-0 top-0 flex h-1/4 items-center pl-[10cqw] pr-[6cqw] font-bold leading-[1.08] tracking-[-0.02em]"
          >
            <span className="line-clamp-3">{title}</span>
          </span>
        </>
      )}
    </div>
  );
}
