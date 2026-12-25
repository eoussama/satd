/**
 * @description
 * Find what a dialog gives the focus to as it opens: whatever in it is marked with `data-first-focus`.
 * A button or a field with `autoFocus` takes the focus before the dialog has noted where it was, and the focus would be lost as the dialog closes.
 *
 * @returns What is marked, or true for the first thing in the dialog that can have the focus, when nothing is marked or it is disabled
 */
export function findFirstFocus(): HTMLElement | true {
  // One dialog can take the place of another, which is still there for a moment as it fades.
  return document.querySelector<HTMLElement>("[data-slot=dialog-content][data-open] [data-first-focus]:not(:disabled)") ?? true;
}
