import type { ISettings } from "../types/settings.type.ts";

import { EPanel } from "../enums/panel.enum.ts";
import { PANEL_DEFAULT_WIDTH } from "./panel.const.ts";
import { DEFAULT_SCREEN } from "./screen.const.ts";
import { DEFAULT_VIEW_OPTIONS } from "./view.const.ts";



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
 * The settings of someone who has changed none: both panels open at their default width,
 * the game's screen laid out at 1920 by 1080, and the view options as they come
 */
export const DEFAULT_SETTINGS: ISettings = {
  version: SETTINGS_VERSION,
  panels: {
    [EPanel.LAYERS]: { width: PANEL_DEFAULT_WIDTH, collapsed: false },
    [EPanel.PROPERTIES]: { width: PANEL_DEFAULT_WIDTH, collapsed: false },
  },
  screen: DEFAULT_SCREEN,
  view: DEFAULT_VIEW_OPTIONS,
};
