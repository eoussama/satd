import { tryCatch, tryCatchSync } from "@eoussama/core";
import { importPawn } from "@satd/pawn";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useImportStore } from "../../state/import.state.ts";
import { SCRIPT_ACCEPT, SCRIPT_EXTENSIONS, SCRIPT_MAX_BYTES } from "../consts/import.const.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { pickFile } from "../file/file.helper.ts";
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
    notify(`${file.name} is larger than the ${SCRIPT_MAX_BYTES / 1024 / 1024} MB code is read from.`, { tone: EToastTone.ERROR });

    return false;
  }

  const [error, buffer] = await tryCatch<Error, ArrayBuffer>(async () => file.arrayBuffer());

  if (error !== null) {
    notify(`${file.name} could not be read. ${error.message}`, { tone: EToastTone.ERROR });

    return false;
  }

  const source = decodeScript(new Uint8Array(buffer));

  if (source.includes("\0")) {
    notify(`${file.name} holds no text the compiler could read.`, { tone: EToastTone.ERROR });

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
 * Find the file of code in what was dropped on the window, by what its name ends with.
 * It has to be looked for while the drop is being told of, which is the only time the browser gives what was dropped.
 *
 * @param transfer - What was dropped, as the drop tells of it
 * @returns The file, or null when what was dropped is no file of code
 */
export function findDroppedScript(transfer: DataTransfer): File | null {
  const file = [...transfer.items].find(item => item.kind === "file")?.getAsFile() ?? transfer.files[0] ?? null;

  return file !== null && SCRIPT_EXTENSIONS.some(extension => file.name.toLowerCase().endsWith(extension)) ? file : null;
}

/**
 * @description
 * Show the code of a file that was dropped on the window in the dialog that imports, for the user to see what is in it
 *
 * @param file - The file
 * @returns A promise that settles once the dialog shows the code, or the file was refused
 */
export async function openDroppedScript(file: File): Promise<void> {
  if (await takeScriptFile(file)) {
    useDialogStore.getState().openDialog(EDialog.IMPORT_PAWN);
  }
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
