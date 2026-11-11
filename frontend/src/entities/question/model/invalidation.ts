const EVENT = "questionsInvalidated";

/** Сообщает остальным, что вопросы виджета изменились и их надо перечитать */
export const invalidateQuestions = (widgetId: number) =>
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { widgetId } }));

export function onQuestionsInvalidated(widgetId: number, reload: () => void) {
  const handler = (event: Event) => {
    if ((event as CustomEvent).detail?.widgetId === widgetId) reload();
  };
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}
