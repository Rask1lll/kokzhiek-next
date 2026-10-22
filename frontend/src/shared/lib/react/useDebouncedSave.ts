import { useCallback, useEffect, useRef } from "react";

type Key = number | string;
type Pending = { timer: ReturnType<typeof setTimeout>; save: () => void };

/**
 * Откладывает сохранение, пока человек печатает: у каждого id своя очередь.
 * При уходе со страницы отложенное сохраняется сразу, иначе последние буквы пропали бы.
 */
export function useDebouncedSave(delay = 500) {
  const queue = useRef(new Map<Key, Pending>());

  useEffect(() => {
    const pending = queue.current;
    return () => {
      pending.forEach(({ timer, save }) => {
        clearTimeout(timer);
        save();
      });
      pending.clear();
    };
  }, []);

  const cancel = useCallback((id: Key) => {
    clearTimeout(queue.current.get(id)?.timer);
    queue.current.delete(id);
  }, []);

  const schedule = useCallback(
    (id: Key, save: () => void) => {
      cancel(id);
      const timer = setTimeout(() => {
        queue.current.delete(id);
        save();
      }, delay);
      queue.current.set(id, { timer, save });
    },
    [cancel, delay]
  );

  return { schedule, cancel };
}
