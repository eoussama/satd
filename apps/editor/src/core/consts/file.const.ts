import type { IFileKind } from "../types/file.type.ts";

import { t } from "@satd/language";



/**
 * @description
 * What the name of a file of any text ends with. One that went through a chat has it, whatever the text is.
 */
export const PLAIN_EXTENSION = ".txt";

/**
 * @description
 * The files of any text, as a chat makes one of a long message
 */
const PLAIN_FILE: IFileKind = { description: t("common.text"), extension: PLAIN_EXTENSION, mime: "text/plain" };

/**
 * @description
 * The files a document is written as text in (docs/dsl.md)
 */
export const SHEET_FILE: IFileKind = { description: t("file.textdrawsAsText"), extension: ".tds", mime: "text/plain", loose: PLAIN_EXTENSION };

/**
 * @description
 * The files prefabs are shared as: JSON, as the files of projects are, each prefab with its id and its version.
 * One that went through a chat as text is opened where one of them is.
 */
export const PREFAB_FILE: IFileKind = { description: t("file.satdPrefabs"), extension: ".tdp", mime: "application/json", also: [PLAIN_FILE] };

/**
 * @description
 * The files projects are saved as: JSON, under a name that says whose it is.
 * A file of text is opened where one of them is, and makes a project of its own. So is one of prefabs, which go among those of this browser.
 */
export const PROJECT_FILE: IFileKind = { description: t("file.satdProject"), extension: ".satd.json", mime: "application/json", also: [SHEET_FILE, PREFAB_FILE] };

/**
 * @description
 * The files settings are exported as
 */
export const SETTINGS_FILE: IFileKind = { description: t("file.satdSettings"), extension: ".json", mime: "application/json" };

/**
 * @description
 * What a file is called when what it is named after leaves nothing a file can be called
 */
export const FILE_NAME_FALLBACK = t("common.untitled");

/**
 * @description
 * The files code is exported as
 */
export const PAWN_FILE: IFileKind = { description: t("file.pawnScript"), extension: ".pwn", mime: "text/plain" };

/**
 * @description
 * The files pictures of the game's screen are exported as
 */
export const PNG_FILE: IFileKind = { description: t("file.pngPicture"), extension: ".png", mime: "image/png" };

/**
 * @description
 * What a file input is told of the two files of a custom model: a model file and a texture dictionary
 */
export const CUSTOM_ACCEPT = ".dff,.txd";
