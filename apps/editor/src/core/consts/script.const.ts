import { t } from "@satd/language";



/**
 * @description
 * What the exported code is called, for whoever does not see where it shows
 */
export const SCRIPT_LABEL = t("script.exportedCode");

/**
 * @description
 * What there is to know of the exported code before anything is typed in it
 */
export const SCRIPT_DESCRIPTION = t("script.itFollowsTheDocumentAndIsNot");

/**
 * @description
 * What is said at the caret when something is typed in the exported code
 */
export const SCRIPT_REFUSAL = t("script.thisCodeFollowsTheDocumentChangeThat");

/**
 * @description
 * What the exported code says while there is none
 */
export const SCRIPT_EMPTY = t("script.thereIsNoCodeYetTheDocument");

/**
 * @description
 * How long what is said at the caret stays there, in milliseconds
 */
export const SCRIPT_REFUSAL_TIME = 5000;

/**
 * @description
 * How long the lines of the code that just changed are lit, in milliseconds. In the second half of it the light goes out.
 */
export const SCRIPT_LIGHT = 1000;
