import type { TNullable } from "@eoussama/core";

import { tryCatch, tryCatchSync } from "@eoussama/core";



/**
 * @description
 * Tell where the caret of a field is, for it to be put back there
 *
 * @param field - What has the focus
 * @returns Puts it back
 */
function keepCaret(field: TNullable<Element>): () => void {
  if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) {
    return () => {};
  }

  const { selectionDirection, selectionEnd, selectionStart } = field;

  // A field of a kind that has no caret says nothing of it, and takes none.
  return () => selectionStart === null ? undefined : field.setSelectionRange(selectionStart, selectionEnd, selectionDirection ?? undefined);
}

/**
 * @description
 * Write a text to the clipboard as the browser copies what is selected, which it lets a page have it do as something is pressed.
 * It takes something that is selected to do so, which is a letter nobody sees, and what is copied is told to it as it asks. All that was selected, and the focus,
 * are as they were after that.
 *
 * @param text - The text
 * @returns True if the clipboard has it, false otherwise
 */
export function writeSelected(text: string): boolean {
  const selection = document.getSelection();
  const focused = document.activeElement;
  const ranges = Array.from({ length: selection?.rangeCount ?? 0 }, (_, index) => selection?.getRangeAt(index)).filter(range => range !== undefined);
  const putBack = keepCaret(focused);
  const holder = document.createElement("span");
  let isTaken = false;

  /**
   * @description
   * Hand the text over in place of what is selected, before anything else hears of it
   *
   * @param event - The browser asking what is copied
   */
  const onCopy = (event: ClipboardEvent): void => {
    event.stopImmediatePropagation();
    event.preventDefault();
    event.clipboardData?.setData("text/plain", text);
    isTaken = event.clipboardData !== null;
  };

  holder.textContent = "-";
  holder.setAttribute("aria-hidden", "true");
  holder.className = "pointer-events-none fixed top-0 left-0 opacity-0 select-text";
  document.body.append(holder);
  selection?.selectAllChildren(holder);
  window.addEventListener("copy", onCopy, true);

  const [, isDone] = tryCatchSync<Error, boolean>(() => document.execCommand("copy"));

  window.removeEventListener("copy", onCopy, true);
  selection?.removeAllRanges();
  holder.remove();
  ranges.forEach(range => selection?.addRange(range));

  if (focused instanceof HTMLElement && document.activeElement !== focused) {
    focused.focus({ preventScroll: true });
  }

  putBack();

  return isDone === true && isTaken;
}

/**
 * @description
 * Write a text to the clipboard. The browser is asked before anything is waited for, so in the very press this is called in.
 *
 * A page that did not come over https has no clipboard to write to, in any browser, and one that has it can be refused: either way
 * the text goes there as what is selected does. Where the browser refused it once, that way comes first.
 *
 * @param text - The text
 * @param isAgain - Whether the browser refused it already, which it did not unless given
 * @returns A promise that settles with null once the clipboard has it, or with the error that says why it does not
 */
export async function writeClipboard(text: string, isAgain: boolean = false): Promise<TNullable<Error>> {
  if ((isAgain || !("clipboard" in navigator)) && writeSelected(text)) {
    return null;
  }

  const [error] = await tryCatch<Error, void>(async () => navigator.clipboard.writeText(text));

  return error === null || writeSelected(text) ? null : error;
}
