/**
 * @description
 * What opens over the editor, once it is open
 */
const OPEN = ":is([data-slot=dialog-content], [data-slot=popover-content])[data-open]";

/**
 * @description
 * Find what a dialog, or what opens beside a field, gives the focus to as it opens: whatever in it is marked with `data-first-focus`.
 * A button or a field with `autoFocus` takes the focus before the dialog has noted where it was, and the focus would be lost as the dialog closes.
 *
 * @returns What is marked, or true for the first thing in there that can have the focus, when nothing is marked or it is disabled
 */
export function findFirstFocus(): HTMLElement | true {
  // One dialog can take the place of another, which is still there for a moment as it fades. What opened last stands behind the others on the page:
  // what opens beside a field of a dialog is meant, and not the dialog.
  return Array.from(document.querySelectorAll(OPEN)).at(-1)?.querySelector<HTMLElement>("[data-first-focus]:not(:disabled)") ?? true;
}
