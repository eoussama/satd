import type { TNullable } from "@eoussama/core";

import type { ICopy } from "../types/copy.type.ts";

import { tryCatch } from "@eoussama/core";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { notify } from "../toast/toast.helper.ts";



/**
 * @description
 * Say how copying a text went
 *
 * @param error - What the browser refused it with, or null when the clipboard has it
 * @param copy - The text, and what is said once the clipboard has it
 */
function tell(error: TNullable<Error>, copy: ICopy): void {
  if (error === null) {
    notify(copy.said, { action: copy.action });
  }
  else {
    notify("The browser did not let the editor write to the clipboard. The text can still be selected and copied by hand.", { tone: EToastTone.ERROR });
  }
}

/**
 * @description
 * Write a text to the clipboard, and say how it went
 *
 * @param copy - The text, and what is said once the clipboard has it
 * @returns A promise that settles once the clipboard has the text, or the user was told that it does not
 */
async function write(copy: ICopy): Promise<void> {
  const [error] = await tryCatch<Error, void>(async () => navigator.clipboard.writeText(copy.text));

  tell(error, copy);
}

/**
 * @description
 * Copy a text to the clipboard, and say how it went
 *
 * @param text - The text
 * @param said - What is said once the clipboard has it
 * @returns A promise that settles once the clipboard has the text, or the user was told that it does not
 */
export async function copyText(text: string, said: string): Promise<void> {
  return write({ text, said });
}

/**
 * @description
 * Copy a text that is still to be made to the clipboard, as one a part of the editor writes that has to be loaded first, and say how it went.
 * Safari lets a page write to the clipboard only in the very click that asks for it. So the clipboard is written to at once,
 * and is handed the text when it is there. A browser that cannot be promised one is given it then.
 *
 * @param read - Makes the text and what is said once the clipboard has it, or gives null when it cannot, which the user was told of
 * @returns A promise that settles once the clipboard has the text, or the user was told that it does not
 */
export async function copyTextLater(read: () => Promise<TNullable<ICopy>>): Promise<void> {
  const reading = read();
  const promised = reading.then((copy) => {
    if (copy === null) {
      throw new Error("There is nothing to copy.");
    }

    return new Blob([copy.text], { type: "text/plain" });
  });

  // A browser that refuses at once never looks at what it was promised.
  promised.catch(() => {});

  const writing = typeof ClipboardItem === "undefined" ? null : tryCatch<Error, void>(async () => navigator.clipboard.write([new ClipboardItem({ "text/plain": promised })]));
  const copy = await reading;
  const [error] = await writing ?? [new Error("A text cannot be promised.")];

  if (copy === null) {
    return;
  }

  if (error === null) {
    tell(null, copy);
  }
  else {
    await write(copy);
  }
}
