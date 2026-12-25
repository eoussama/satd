import type { IVector2 } from "@satd/model";



/**
 * @description
 * What a document is called until the user names it
 */
export const DEFAULT_DOCUMENT_NAME = "Untitled";

/**
 * @description
 * What the name of a new TextDraw starts with. A number follows it, the first one that makes a name no TextDraw has.
 */
export const TEXTDRAW_NAME_STEM = "TextDraw";

/**
 * @description
 * The text a new TextDraw shows, so that there is something of it to see and to pick on the screen.
 * The text the model starts from is an underscore, which draws a blank.
 */
export const NEW_TEXTDRAW_TEXT = "TextDraw";

/**
 * @description
 * How far a duplicate is put from the TextDraw it is a copy of, in canvas units, so that it does not hide it
 */
export const DUPLICATE_OFFSET: IVector2 = { x: 8, y: 8 };
