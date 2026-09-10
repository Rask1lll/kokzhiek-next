import type { ComponentProps } from "react";
import BookCover from "./BookCover";
import styles from "./book.module.css";

/** Книга в объёме. Внутри элемента с классом group при наведении приоткрывается. */
export default function Book3D({ className = "", ...cover }: ComponentProps<typeof BookCover>) {
  return (
    <div className={`${styles.stage} ${className}`}>
      <div className={styles.book}>
        <span className={styles.back} />
        <span className={styles.edge} />
        <span className={styles.sheet}>
          <i /><i /><i /><i /><i />
        </span>
        <div className={styles.front}>
          <BookCover {...cover} />
        </div>
      </div>
    </div>
  );
}
