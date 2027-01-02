import type { TNullable, TResult } from "@eoussama/core";

import type { IOpenedFile } from "../types/file.type.ts";
import type { IProject } from "../types/project.type.ts";
import type { IReadSheet } from "../types/sheet.type.ts";

import { tryCatch } from "@eoussama/core";
import { t } from "@satd/language";
import { toPlainSheet } from "../character/code.helper.ts";
import { toUnfenced } from "../character/fence.helper.ts";
import { toPlainName } from "../character/plain.helper.ts";
import { PLAIN_EXTENSION, PREFAB_FILE, SHEET_FILE } from "../consts/file.const.ts";
import { SHEET_MAX_LENGTH, SHEET_SIGN } from "../consts/sheet.const.ts";
import { ESheetTab } from "../enums/sheet-tab.enum.ts";
import { readText } from "../file/decode.helper.ts";
import { holdsScript } from "../import/source.helper.ts";
import { showSheet } from "../panel/sheet.helper.ts";
import { isPrefabText } from "../prefab/file.helper.ts";
import { createProject } from "../project/project.helper.ts";
import { loadEngine } from "./engine.helper.ts";



/**
 * @description
 * Check if a file is one a document is written as text in, by what its name ends with
 *
 * @param name - What the file is called
 * @returns True if it is, false otherwise
 */
export function isSheetFile(name: string): boolean {
  return name.toLowerCase().endsWith(SHEET_FILE.extension);
}

/**
 * @description
 * Tell what is meant by the text of a document that comes from elsewhere, as from a file or a chat
 *
 * @param text - The text, as it was read
 * @returns The text that is meant, each line of which ends with a line feed
 */
function toSource(text: string): string {
  return toPlainSheet(toUnfenced(text)).replaceAll(/\r\n?/g, "\n");
}

/**
 * @description
 * Read a text of any kind as a screen that is written as text. This is the one check of whether it is one, for a text that is pasted on the canvas
 * and for a file that does not say what it holds alike. What reads one is loaded only for a text that may be one.
 *
 * @param text - The text
 * @returns A promise that settles with the TextDraws of the screen, or its palettes where it has nothing else, or with null when it is any other text.
 * It settles with an error when what reads it could not be loaded, which the user was told.
 */
async function readScreen(text: string): Promise<TResult<Error, TNullable<IReadSheet>>> {
  if (text.length > SHEET_MAX_LENGTH || !SHEET_SIGN.test(text)) {
    return [null, null];
  }

  const engine = await loadEngine();

  return engine === null ? [new Error(t("sheet.whatReadsItCouldNotBeLoaded")), null] : [null, engine.readCopied(engine.writeWhole(toSource(text)))];
}

/**
 * @description
 * Take a file of plain text for what it holds. A chat makes a file called message.txt of a long message, and some systems add the ending to any text.
 * One that holds a screen that is written as text, or prefabs, is called what such a file is, and any other is left as it is, for the code it may hold.
 * Code that creates a TextDraw comes first where a text has both, as it does where one is pasted.
 *
 * @param file - The file
 * @returns A promise that settles with the file, under the name that says what it is
 */
export async function nameByText(file: File): Promise<File> {
  if (!file.name.toLowerCase().endsWith(PLAIN_EXTENSION) || file.size > SHEET_MAX_LENGTH) {
    return file;
  }

  const [error, text] = await tryCatch<Error, string>(async () => readText(file));

  if (error !== null) {
    return file;
  }

  const name = file.name.slice(0, -PLAIN_EXTENSION.length);
  const { lastModified, type } = file;

  if (isPrefabText(text)) {
    return new File([file], name.toLowerCase().endsWith(PREFAB_FILE.extension) ? name : `${name}${PREFAB_FILE.extension}`, { type, lastModified });
  }

  const [failure, screen] = await readScreen(text);

  // What cannot be read now may be one, which is said as such a file is opened.
  if ((failure === null && (screen === null || screen.textdraws.length === 0)) || await holdsScript(text) !== false) {
    return file;
  }

  return new File([file], isSheetFile(name) ? name : `${name}${SHEET_FILE.extension}`, { type, lastModified });
}

/**
 * @description
 * Make a project of a file of text, which keeps the text as it is: its comments, its groups and its named values.
 * Only characters that look like others or do not show are made the ones that are meant, as when they are pasted,
 * and of the answer of a chat only the code is taken.
 * The document is called what the text calls it, or else what the file is. A text with things wrong with it is taken all the same,
 * and what is wrong is told where the text shows. One in which nothing can be read is refused, and so is a file that holds no text.
 *
 * @param file - The file, as it was read
 * @returns A promise that settles with the project, or with an error that says why there is none
 */
export async function readSheetFile(file: Pick<IOpenedFile, "name" | "text">): Promise<TResult<Error, IProject>> {
  if (file.text.length > SHEET_MAX_LENGTH) {
    return [new Error(t("sheet.itIsTooLargeToBeThe")), null];
  }

  // No text has the character numbered 0. A file that has it is a picture, or something else that only goes by the name of a text.
  if (file.text.includes("\0")) {
    return [new Error(t("sheet.itHoldsNoText")), null];
  }

  const engine = await loadEngine();

  if (engine === null) {
    return [new Error(t("sheet.whatReadsItCouldNotBeLoaded")), null];
  }

  const source = engine.writeWhole(toSource(file.text));
  const document = engine.readDocument(source, toPlainName(file.name.slice(0, -SHEET_FILE.extension.length)));

  return document === null ? [new Error(t("sheet.thereIsNoTextdrawInItThat")), null] : [null, createProject(document, { sheet: source })];
}

/**
 * @description
 * Hand over the TextDraws of a text that was copied, when it is a screen that is written as text, or the palettes of one that has nothing else
 *
 * @param text - The text
 * @param take - Takes what was read
 * @returns A promise that settles with whether there is nothing more to say of the text: what it has was handed over, or the user was told
 * that what reads it could not be loaded. It is false when it is any other text.
 */
export async function takeSheetText(text: string, take: (read: IReadSheet) => void): Promise<boolean> {
  const [error, screen] = await readScreen(text);

  if (error === null && screen !== null) {
    take(screen);
  }

  return error !== null || screen !== null;
}

/**
 * @description
 * Show the text of the document, which is what was just opened, in its panel, whatever the panel shows
 */
export function showText(): void {
  showSheet(ESheetTab.TEXT);
}
