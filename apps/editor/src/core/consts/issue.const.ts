import { t } from "@satd/language";



/**
 * @description
 * How long the document has to stay as it is before it is validated, in milliseconds.
 * It is long enough for a word to be typed without a validation between its letters, and short enough to feel at once.
 */
export const VALIDATION_DELAY = 150;

/**
 * @description
 * How tall a row of the list of issues is, in CSS pixels: the name of the TextDraw and three lines of what is wrong,
 * or two of them with a button under them that mends it.
 * Every row is as tall, which is what lets the list render only the ones in view.
 */
export const ISSUE_ROW_HEIGHT = 88;

/**
 * @description
 * What an issue with the document as a whole is listed under, where an issue with a TextDraw has its name
 */
export const DOCUMENT_ISSUE_TITLE = t("common.document");
