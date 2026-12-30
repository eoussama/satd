import type { TNullable } from "@eoussama/core";



/**
 * @description
 * Leave all of a field selected that a click selected as it gave it the focus, for the whole page. Safari puts the cursor where the click was
 * once the button is let go, and what was typed next went in between what the field held: a 17 typed over a 10 became 1017.
 * A field that has the focus already is clicked as ever, and one that part of was dragged over keeps that part.
 *
 * @returns Stops doing so
 */
export function keepPressedSelection(): () => void {
  let pressed: TNullable<HTMLInputElement> = null;

  const onDown = ({ target }: MouseEvent): void => {
    pressed = target instanceof HTMLInputElement && target !== document.activeElement ? target : null;
  };

  const onUp = (event: MouseEvent): void => {
    if (pressed !== null && event.target === pressed && pressed.value !== "" && pressed.selectionStart === 0 && pressed.selectionEnd === pressed.value.length) {
      event.preventDefault();
    }

    pressed = null;
  };

  document.addEventListener("mousedown", onDown, true);
  document.addEventListener("mouseup", onUp, true);

  return () => {
    document.removeEventListener("mousedown", onDown, true);
    document.removeEventListener("mouseup", onUp, true);
  };
}
