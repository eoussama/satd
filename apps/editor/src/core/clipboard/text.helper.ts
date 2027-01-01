import type { TNullable } from "@eoussama/core";

import type { ICopy } from "../types/copy.type.ts";

import { tryCatch } from "@eoussama/core";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { notify } from "../toast/toast.helper.ts";
import { writeClipboard } from "./write.helper.ts";



/**
 * @description
 * Say how copying a text went. A browser that refused it once may have done so for the moment it was asked in: Safari lets a page write to the clipboard
 * only as something is pressed, and not once anything else wrote to it meanwhile. The text is there by now, so a press of the button of the message copies it.
 *
 * @param error - What the browser refused it with, or null when the clipboard has it
 * @param copy - The text, and what is said once the clipboard has it
 * @param isAgain - Whether that button was pressed already
 */
function tell(error: TNullable<Error>, copy: ICopy, isAgain: boolean): void {
  if (error === null) {
    notify(copy.said, { action: copy.action });
    copy.onCopied?.();
  }
  else if (isAgain) {
    notify("The browser does not let the editor write to the clipboard. The text can still be selected and copied by hand.", { tone: EToastTone.ERROR });
  }
  else {
    notify("The browser did not let the editor write to the clipboard just then.", { tone: EToastTone.ERROR, action: { label: "Copy", run: () => void write(copy, true) } });
  }
}

/**
 * @description
 * Write a text to the clipboard, and say how it went. The browser is asked before anything is waited for, so in the very press this is called in.
 *
 * @param copy - The text, and what is said once the clipboard has it
 * @param isAgain - Whether the browser refused it once already, which it did not unless given
 * @returns A promise that settles once the clipboard has the text, or the user was told that it does not
 */
async function write(copy: ICopy, isAgain: boolean = false): Promise<void> {
  tell(await writeClipboard(copy.text, isAgain), copy, isAgain);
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
 * Copy a text that a part of the editor makes to the clipboard, and say how it went.
 *
 * Safari lets a page write to the clipboard only in the very click that asks for it. So a text that can be made at once is, and is written there and then.
 * For one whose part has to be loaded first the clipboard is written to at once as well, and is handed the text when it is there.
 * A browser that cannot be promised one, or takes back its leave meanwhile, is given it then.
 *
 * @param make - Makes the text and what is said once the clipboard has it, at once or later, or gives null when it cannot, which the user was told of
 * @returns A promise that settles once the clipboard has the text, or the user was told that it does not
 */
export async function copyMade(make: () => TNullable<ICopy> | Promise<TNullable<ICopy>>): Promise<void> {
  const made = make();

  if (!(made instanceof Promise)) {
    return made === null ? undefined : write(made);
  }

  const promised = made.then((copy) => {
    if (copy === null) {
      throw new Error("There is nothing to copy.");
    }

    return new Blob([copy.text], { type: "text/plain" });
  });

  // A browser that refuses at once never looks at what it was promised.
  promised.catch(() => {});

  const writing = typeof ClipboardItem === "undefined" ? null : tryCatch<Error, void>(async () => navigator.clipboard.write([new ClipboardItem({ "text/plain": promised })]));
  const copy = await made;
  const [error] = await writing ?? [new Error("A text cannot be promised.")];

  if (copy === null) {
    return;
  }

  if (error === null) {
    tell(null, copy, false);
  }
  else {
    await write(copy);
  }
}
