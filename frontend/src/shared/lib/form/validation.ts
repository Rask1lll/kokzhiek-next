export const isEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value.trim());

/** Ставит курсор в первое поле с ошибкой, когда React уже отметил ошибочные поля. */
export function focusFirstInvalid(form: HTMLFormElement) {
  requestAnimationFrame(() => {
    form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  });
}
