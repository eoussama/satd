import type { IPawnImportOptions } from "../types/index.ts";



/**
 * @description
 * How code is read when nothing else is asked: the TextDraws get the ids textdraw-1, textdraw-2 and so on
 */
export const DEFAULT_IMPORT_OPTIONS: IPawnImportOptions = {
  idPrefix: "textdraw-",
};
