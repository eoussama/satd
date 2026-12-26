import type { TNullable } from "@eoussama/core";

import { tryCatch } from "@eoussama/core";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useImportStore } from "../../state/import.state.ts";
import { askForPart } from "../app/ask.helper.ts";
import { toPlainScript } from "../character/code.helper.ts";
import { toUnfenced } from "../character/fence.helper.ts";
import { SCRIPT_ACCEPT, SCRIPT_EXTENSIONS, SCRIPT_MAX_BYTES, SCRIPT_SIGN } from "../consts/import.const.ts";
import { READER_PART } from "../consts/part.const.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { readText } from "../file/decode.helper.ts";
import { pickFile } from "../file/file.helper.ts";
import { describeFileError } from "../file/problem.helper.ts";
import { notify } from "../toast/toast.helper.ts";



/**
 * @description
 * Take the code of a file as what is to be imported. A file that is too large to be a script, cannot be read or holds no text is said so.
 * No text has the character numbered 0. A file that has it is a compiled script or a picture.
 * One that was saved as UTF-16 is read all the same, though the compiler does not take it.
 *
 * @param file - The file
 * @returns A promise that settles with whether the code was taken
 */
async function takeScriptFile(file: File): Promise<boolean> {
  if (file.size > SCRIPT_MAX_BYTES) {
    notify(`${file.name} was not imported. It is larger than the ${SCRIPT_MAX_BYTES / 1024 / 1024} MB a script can have.`, { tone: EToastTone.ERROR });

    return false;
  }

  const [error, source] = await tryCatch<Error, string>(async () => readText(file));

  if (error !== null) {
    notify(`${file.name} could not be read. ${describeFileError(error)}`, { tone: EToastTone.ERROR });

    return false;
  }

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
 * Check if a text of any kind is code that creates a TextDraw. What reads code is loaded only for a text that may be some.
 *
 * @param text - The text
 * @returns A promise that settles with whether it is, or with null when what reads code could not be loaded, which the user was told
 */
export async function holdsScript(text: string): Promise<TNullable<boolean>> {
  if (!SCRIPT_SIGN.test(text)) {
    return false;
  }

  const reader = await askForPart(READER_PART, "The Pawn import");

  return reader === null ? null : reader.createsTextDraws(toPlainScript(toUnfenced(text)));
}

/**
 * @description
 * Show a text in the dialog that imports, when it is code that creates a TextDraw
 *
 * @param text - The text, such as one that was pasted on the canvas
 * @returns A promise that settles with whether there is nothing more to say of the text: the dialog shows it, or the user was told
 * that what reads code could not be loaded. It is false when it is any other text.
 */
export async function openScriptText(text: string): Promise<boolean> {
  const isScript = await holdsScript(text);

  if (isScript === true) {
    useImportStore.getState().take(text);
    useDialogStore.getState().openDialog(EDialog.IMPORT_PAWN);
  }

  return isScript !== false;
}
