import type { IPart } from "../types/part.type.ts";

import { createPart } from "../app/part.helper.ts";



/*
 * The parts of the editor that are not loaded with the rest: what shows only once something is opened, with all that only it needs.
 * A file that is loaded with the editor imports nothing of them but types.
 */

/**
 * @description
 * The field of the text of the document, with the editor of code it is made with
 */
export const TEXT_PART = createPart(async () => import("../../components/sheet/sheet-field/SheetField.tsx"));

/**
 * @description
 * The field of the exported code, on the same editor of code
 */
export const SCRIPT_PART = createPart(async () => import("../../components/export/script-field/ScriptField.tsx"));

/**
 * @description
 * The field Pawn code is pasted or typed in to be imported, on the same editor of code
 */
export const CODE_PART = createPart(async () => import("../../components/generic/code-field/CodeField.tsx"));

/**
 * @description
 * Every part of the editor that is loaded once it is asked for, in the order they are loaded ahead once the editor shows:
 * what is likely to be opened first comes first
 */
export const PARTS: ReadonlyArray<IPart<object>> = [
  SCRIPT_PART,
  TEXT_PART,
  CODE_PART,
];
