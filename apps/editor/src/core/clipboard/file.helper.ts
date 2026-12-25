import { tryCatch } from "@eoussama/core";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { notify } from "../toast/toast.helper.ts";



/**
 * @description
 * Copy a file to the clipboard as what it holds, such as a picture to be pasted in a chat, and say how it went
 *
 * @param file - The file, of a kind the clipboard takes
 * @param said - What is said once the clipboard has it
 * @returns A promise that settles once the clipboard has the file, or the user was told that it does not
 */
export async function copyFile(file: Blob, said: string): Promise<void> {
  const [error] = await tryCatch<Error, void>(async () => navigator.clipboard.write([new ClipboardItem({ [file.type]: file })]));

  if (error === null) {
    notify(said);
  }
  else {
    notify("The browser did not let the editor write to the clipboard. The file can still be downloaded.", { tone: EToastTone.ERROR });
  }
}
