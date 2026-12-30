import type { TNullable } from "@eoussama/core";



/**
 * @description
 * Check if a field has all of what it holds selected, which one that is typed over does as it takes the focus
 *
 * @param field - The field
 * @returns True if it has, false otherwise, and for one that holds nothing
 */
function isWhole(field: HTMLInputElement): boolean {
  return field.value !== "" && field.selectionStart === 0 && field.selectionEnd === field.value.length;
}

/**
 * @description
 * Have a field that selects what it holds as it takes the focus hold on to that once the click that gave it the focus is over,
 * so that what is typed next takes the place of it. Safari takes a press on what is selected for the start of a drag, and puts the caret there
 * as the button is let go of: what is typed would be added there. What was selected by dragging over the field stays selected.
 *
 * @returns Stops it
 */
export function keepSelected(): () => void {
  // The field the button went down on, for as long as that is what gave it the focus.
  let pressed: TNullable<HTMLInputElement> = null;

  /**
   * @description
   * Take note of the field that is about to have the focus
   *
   * @param event - The button going down
   */
  const onPress = (event: PointerEvent): void => {
    pressed = event.target instanceof HTMLInputElement && event.target !== document.activeElement ? event.target : null;
  };

  /**
   * @description
   * Take back what the field had selected as it was left, before the field itself hears of the focus: it says nothing of what the field does then
   *
   * @param event - A field taking the focus, on its way there, which every browser tells of before what React listens to
   */
  const onFocusFirst = (event: FocusEvent): void => {
    if (pressed !== null && event.target === pressed && isWhole(pressed)) {
      pressed.setSelectionRange(0, 0);
    }
  };

  /**
   * @description
   * Let go of a field that selects nothing as it takes the focus: where it is clicked is where its caret is to be
   *
   * @param event - A field taking the focus, heard of after the field itself did
   */
  const onFocus = (event: FocusEvent): void => {
    if (pressed !== null && (event.target !== pressed || !isWhole(pressed))) {
      pressed = null;
    }
  };

  /**
   * @description
   * Keep the browser from putting the caret where the field was clicked, and select what it holds again where it has already
   *
   * @param event - The button going up
   */
  const onRelease = (event: MouseEvent): void => {
    const field = pressed;

    pressed = null;

    if (field === null || event.target !== field || field !== document.activeElement || (!isWhole(field) && field.selectionStart !== field.selectionEnd)) {
      return;
    }

    event.preventDefault();
    field.select();
  };

  window.addEventListener("pointerdown", onPress, true);
  window.addEventListener("focus", onFocusFirst, true);
  window.addEventListener("focusin", onFocus);
  window.addEventListener("mouseup", onRelease);

  return () => {
    window.removeEventListener("pointerdown", onPress, true);
    window.removeEventListener("focus", onFocusFirst, true);
    window.removeEventListener("focusin", onFocus);
    window.removeEventListener("mouseup", onRelease);
  };
}
