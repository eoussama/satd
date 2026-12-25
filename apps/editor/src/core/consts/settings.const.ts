import type { ISettings } from "../types/settings.type.ts";

import { EPanel } from "../enums/panel.enum.ts";
import { PANEL_DEFAULT_WIDTH } from "./panel.const.ts";



/**
 * @description
 * The version of the format the settings are kept in.
 * It goes up when the format changes in a way an older build cannot read.
 */
export const SETTINGS_VERSION: ISettings["version"] = 1;

/**
 * @description
 * The key the settings are kept under in the browser's local storage
 */
export const SETTINGS_STORAGE_KEY = "satd.settings";

/**
 * @description
 * The settings of someone who has changed none: both panels open, at their default width
 */
export const DEFAULT_SETTINGS: ISettings = {
  version: SETTINGS_VERSION,
  panels: {
    [EPanel.LAYERS]: { width: PANEL_DEFAULT_WIDTH, collapsed: false },
    [EPanel.PROPERTIES]: { width: PANEL_DEFAULT_WIDTH, collapsed: false },
  },
};
