/**
 * @description
 * What every key starts with that the editor keeps something under. A browser that has none was never used with it.
 */
export const STORAGE_PREFIX = "satd.";

/**
 * @description
 * The key the settings are kept under in the browser's local storage. The language is read from there before anything else of the editor is there.
 */
export const SETTINGS_STORAGE_KEY = "satd.settings";

/**
 * @description
 * The key the id of the project that is open is kept under, for the editor to open with: for each window by itself, which a reload
 * brings back to its own project, and for the browser as a whole, which a new window opens with
 */
export const PROJECT_STORAGE_KEY = "satd.project";

/**
 * @description
 * The key the tabs of a window are kept under, for the editor to open with them again: for each window by itself, and for the browser as a whole,
 * as the project that is open is. Which of them is on is what that says.
 */
export const TABS_STORAGE_KEY = "satd.tabs";
