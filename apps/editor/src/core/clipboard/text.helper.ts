import { tryCatch } from "@eoussama/core";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { notify } from "../toast/toast.helper.ts";



/**
 * @description
 * Copy a text to the clipboard, and say how it went
 *
 * @param text - The text
 * @param said - What is said once the clipboard has it
 * @returns A promise that settles once the clipboard has the text, or the user was told that it does not
 */
export async function copyText(text: string, said: string): Promise<void> {
  const [error] = await tryCatch<Error, void>(async () => navigator.clipboard.writeText(text));

  if (error === null) {
    notify(said);
  }
  else {
    notify("The browser did not let the editor write to the clipboard. The text can still be selected and copied by hand.", { tone: EToastTone.ERROR });
  }
}
