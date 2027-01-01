import { t } from "@satd/language";



/**
 * @description
 * What the names of the files code is read from end with: scripts, and files of text, which code is often passed around in
 */
export const SCRIPT_EXTENSIONS: ReadonlyArray<string> = [".pwn", ".inc", ".p", ".txt"];

/**
 * @description
 * What a file input is told of the files code is read from: those, and any other file of text
 */
export const SCRIPT_ACCEPT = [...SCRIPT_EXTENSIONS, "text/plain"].join(",");

/**
 * @description
 * The largest file code is read from, in bytes. The largest gamemodes are a part of it.
 */
export const SCRIPT_MAX_BYTES = 8 * 1024 * 1024;

/**
 * @description
 * What any code that creates a TextDraw has in it, in the name of the function that does. A text without it need not be read to know that it is none.
 */
export const SCRIPT_SIGN = /TextDraw/;

/**
 * @description
 * How long code has to stay as it is before it is read, in milliseconds, so that it is not read for each letter that is typed
 */
export const READING_DELAY = 150;

/**
 * @description
 * How tall a row of the list of the TextDraws that were found is, in CSS pixels
 */
export const FOUND_ROW_HEIGHT = 28;

/**
 * @description
 * What the field is called that code is pasted or typed in to be imported, and what it says while it holds none
 */
export const IMPORT_FIELD = { label: t("common.pawnCode"), placeholder: t("import.pasteTheCodeOfAScriptHere") };
