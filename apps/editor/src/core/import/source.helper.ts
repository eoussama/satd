import { tryCatch, tryCatchSync } from "@eoussama/core";
import { importPawn } from "@satd/pawn";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useImportStore } from "../../state/import.state.ts";
import { SCRIPT_ACCEPT, SCRIPT_EXTENSIONS, SCRIPT_MAX_BYTES } from "../consts/import.const.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { pickFile } from "../file/file.helper.ts";
import { describeFileError } from "../file/problem.helper.ts";
import { notify } from "../toast/toast.helper.ts";



/**
 * @description
 * Read the bytes of a file of code as text, the way the compiler tells the encoding of a file: as UTF-8 when all of it is valid UTF-8,
 * and byte for byte otherwise, which is what a file saved as Windows-1252 is
 *
 * @param bytes - What the file holds
 * @returns The code
 */
export function decodeScript(bytes: Uint8Array<ArrayBuffer>): string {
  const [error, text] = tryCatchSync(() => new TextDecoder("utf-8", { fatal: true }).decode(bytes));

  return error === null ? text : new TextDecoder("windows-1252").decode(bytes);
}

/**
 * @description
 * Take the code of a file as what is to be imported. A file that is too large to be a script, cannot be read or holds no text is said so.
 * No text has the character numbered 0. A file that has it is a compiled script, a picture, or a text in an encoding
 * the compiler does not read either.
 *
 * @param file - The file
 * @returns A promise that settles with whether the code was taken
 */
async function takeScriptFile(file: File): Promise<boolean> {
  if (file.size > SCRIPT_MAX_BYTES) {
    notify(`${file.name} was not imported. It is larger than the ${SCRIPT_MAX_BYTES / 1024 / 1024} MB a script can have.`, { tone: EToastTone.ERROR });

    return false;
  }

  const [error, buffer] = await tryCatch<Error, ArrayBuffer>(async () => file.arrayBuffer());

  if (error !== null) {
    notify(`${file.name} could not be read. ${describeFileError(error)}`, { tone: EToastTone.ERROR });

    return false;
  }

  const source = decodeScript(new Uint8Array(buffer));

  if (source.includes("\0")) {
    notify(`${file.name} was not imported. It holds no text the compiler could read: give the source of the script, a .pwn or .inc file.`, { tone: EToastTone.ERROR });

    return false;
  }

  useImportStore.getState().take(source, file.name);

  return true;
}

/**
 * @description
 * Ask the user for a file of code, and take its code as what is to be imported
 *
 * @returns A promise that settles once the code was taken, the file was refused, or the user gave up
 */
export async function pickScript(): Promise<void> {
  const file = await pickFile(SCRIPT_ACCEPT);

  if (file !== null) {
    await takeScriptFile(file);
  }
}

/**
 * @description
 * Check if a file is one of code, by what its name ends with
 *
 * @param name - What the file is called
 * @returns True if it is, false otherwise
 */
export function isScriptFile(name: string): boolean {
  return SCRIPT_EXTENSIONS.some(extension => name.toLowerCase().endsWith(extension));
}

/**
 * @description
 * Show the code of a file the user handed over, as one that was dropped on the window, in the dialog that imports, for the user to see what is in it
 *
 * @param file - The file
 * @returns A promise that settles with whether the dialog shows the code, which it does not when the file was refused
 */
export async function openScriptFile(file: File): Promise<boolean> {
  if (!await takeScriptFile(file)) {
    return false;
  }

  useDialogStore.getState().openDialog(EDialog.IMPORT_PAWN);

  return true;
}

/**
 * @description
 * Show a text in the dialog that imports, when it is code that creates a TextDraw
 *
 * @param text - The text, such as one that was pasted on the canvas
 * @returns True if it was, and the dialog shows it, false when it is any other text
 */
export function openScriptText(text: string): boolean {
  if (importPawn(text).textdraws.length === 0) {
    return false;
  }

  useImportStore.getState().take(text);
  useDialogStore.getState().openDialog(EDialog.IMPORT_PAWN);

  return true;
}
