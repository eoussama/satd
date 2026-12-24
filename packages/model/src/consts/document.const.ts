import type { IDocument } from "../types/index.ts";



/**
 * @description
 * The version of the format documents are written in.
 * It goes up when the format changes in a way an older editor cannot read.
 */
export const DOCUMENT_VERSION: IDocument["version"] = 1;
