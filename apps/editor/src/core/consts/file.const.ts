import type { IFileKind } from "../types/file.type.ts";



/**
 * @description
 * The files projects are saved as: JSON, under a name that says whose it is
 */
export const PROJECT_FILE: IFileKind = { description: "SATD project", extension: ".satd.json" };

/**
 * @description
 * The files settings are exported as
 */
export const SETTINGS_FILE: IFileKind = { description: "SATD settings", extension: ".json" };

/**
 * @description
 * What every file the editor opens and saves is to a browser: JSON
 */
export const FILE_MIME = "application/json";

/**
 * @description
 * What a file is called when what it is named after leaves nothing a file can be called
 */
export const FILE_NAME_FALLBACK = "Untitled";
