import type { ICanvasSettings, IEditorSettings, IHudSettings, ISettings } from "../types/settings.type.ts";

import { CHAT_PAGE_MIN, EHudClient, EHudPart } from "@satd/hud";
import { EScope } from "@satd/model";
import { EAlignTarget } from "../enums/align-target.enum.ts";
import { EConfirmation } from "../enums/confirmation.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { ERulerUnit } from "../enums/ruler-unit.enum.ts";
import { ESheetTab } from "../enums/sheet-tab.enum.ts";
import { ESnapTarget } from "../enums/snap-target.enum.ts";
import { ETheme } from "../enums/theme.enum.ts";
import { EWheelAction } from "../enums/wheel-action.enum.ts";
import { DEFAULT_BACKGROUND } from "./background.const.ts";
import { DEFAULT_PAWN_SETTINGS } from "./export.const.ts";
import { HALF_DEFAULT_SHARE, PANEL_DEFAULT_WIDTH, SHEET_PANEL_WIDTHS } from "./panel.const.ts";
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
 * What the file the settings are exported to is called
 */
export const SETTINGS_FILE_NAME = "satd-settings.json";

/**
 * @description
 * The least distance things snap from, in CSS pixels: nearer than a pixel nothing can be told apart
 */
export const SNAP_THRESHOLD_MIN = 1;

/**
 * @description
 * The greatest distance things snap from, in CSS pixels. Beyond it whatever is moved jumps more than it follows the pointer.
 */
export const SNAP_THRESHOLD_MAX = 32;

/**
 * @description
 * The smallest step a nudge or a rounding can have, in canvas units: a hundredth, which is finer than a pixel of any screen
 */
export const STEP_MIN = 0.01;

/**
 * @description
 * The largest step a nudge or a rounding can have, in canvas units
 */
export const STEP_MAX = 100;

/**
 * @description
 * How the canvas behaves for someone who has changed nothing: things snap from 6 pixels to the guides, the grid, the screen and each other,
 * an arrow key moves by a unit and by ten with Shift, a dragged position is rounded to whole units,
 * several TextDraws are aligned among themselves, the rulers count in canvas units and the wheel pans
 */
export const DEFAULT_CANVAS_SETTINGS: ICanvasSettings = {
  snapThreshold: 6,
  snapTargets: {
    [ESnapTarget.GUIDES]: true,
    [ESnapTarget.GRID]: true,
    [ESnapTarget.SCREEN]: true,
    [ESnapTarget.TEXTDRAWS]: true,
  },
  nudge: 1,
  bigNudge: 10,
  round: true,
  roundStep: 1,
  alignTo: EAlignTarget.SELECTION,
  rulerUnit: ERulerUnit.CANVAS,
  wheel: EWheelAction.PAN,
};

/**
 * @description
 * What the editor does for someone who has changed nothing: it has the colors of the system, and starts a project laid out at 1920 by 1080,
 * over black and with its code for open.mp, and a TextDraw that is global. The properties the game ignores are left out of the panel, and the panel of the text shows the text.
 * It asks before deleting a project, before leaving a file behind and before resetting the settings.
 */
export const DEFAULT_EDITOR_SETTINGS: IEditorSettings = {
  theme: ETheme.AUTO,
  screen: DEFAULT_SCREEN,
  server: DEFAULT_PAWN_SETTINGS.target,
  background: DEFAULT_BACKGROUND,
  scope: EScope.GLOBAL,
  showIgnored: false,
  sheetTab: ESheetTab.TEXT,
  confirmations: {
    [EConfirmation.DELETE_PROJECT]: true,
    [EConfirmation.LEAVE_FILE]: true,
    [EConfirmation.RESET_SETTINGS]: true,
  },
};

/**
 * @description
 * What shows of the HUD and of SA-MP for someone who has changed nothing: none of it. Once a part is turned on it shows as the current client
 * has it, with a chat of as many lines as it is installed with.
 */
export const DEFAULT_HUD_SETTINGS: IHudSettings = {
  parts: {
    [EHudPart.MAP]: false,
    [EHudPart.HEALTH]: false,
    [EHudPart.MONEY]: false,
    [EHudPart.WEAPON]: false,
    [EHudPart.CLOCK]: false,
    [EHudPart.STARS]: false,
    [EHudPart.CHAT]: false,
    [EHudPart.KILLS]: false,
  },
  client: EHudClient.CURRENT,
  chatLines: CHAT_PAGE_MIN,
  typing: false,
};

/**
 * @description
 * The settings of someone who has changed none: the side panel open at its default width, shared evenly, and the text closed, the view options, the canvas
 * and the editor as they come, and every command with the shortcuts it starts with
 */
export const DEFAULT_SETTINGS: ISettings = {
  version: SETTINGS_VERSION,
  panels: {
    [EPanel.SHEET]: { width: SHEET_PANEL_WIDTHS.initial, collapsed: true },
    [EPanel.SIDE]: { width: PANEL_DEFAULT_WIDTH, collapsed: false },
  },
  halves: { share: HALF_DEFAULT_SHARE, collapsed: null },
  view: DEFAULT_VIEW_OPTIONS,
  canvas: DEFAULT_CANVAS_SETTINGS,
  editor: DEFAULT_EDITOR_SETTINGS,
  hud: DEFAULT_HUD_SETTINGS,
  shortcuts: {},
};
