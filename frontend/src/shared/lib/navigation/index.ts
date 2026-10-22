import { usePathname as useNextPathname, useSearchParams as useNextSearchParams } from "next/navigation";

// Папка pages/ в корне заставляет Next считать адрес возможным null (как в старом роутере).
// В app/ он есть всегда, поэтому проверка живёт здесь, а не на каждом экране.
const EMPTY = new URLSearchParams();

export const useSearchParams = () => useNextSearchParams() ?? EMPTY;
export const usePathname = () => useNextPathname() ?? "";
