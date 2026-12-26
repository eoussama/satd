import type { TPanel } from "../enums/panel.enum.ts";
import type { IPanelInfo, IPanelWidths } from "../types/panel.type.ts";

import { ECommand } from "../enums/command.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { ESide } from "../enums/side.enum.ts";



/**
 * @description
 * How wide a panel is until the user resizes it, in CSS pixels
 */
export const PANEL_DEFAULT_WIDTH = 264;

/**
 * @description
 * The narrowest a panel can be made, in CSS pixels
 */
export const PANEL_MIN_WIDTH = 200;

/**
 * @description
 * The widest a panel can be made, in CSS pixels
 */
export const PANEL_MAX_WIDTH = 480;

/**
 * @description
 * How wide a panel of a list or of fields can be
 */
export const PANEL_WIDTHS: IPanelWidths = { initial: PANEL_DEFAULT_WIDTH, min: PANEL_MIN_WIDTH, max: PANEL_MAX_WIDTH };

/**
 * @description
 * How wide the panel of the text can be. It starts with room for the lines of a rule and the numbers of the lines before them,
 * is never too narrow for the longest property with a color, and is made as wide as the window lets it.
 */
export const SHEET_PANEL_WIDTHS: IPanelWidths = { initial: 380, min: 280, max: 1600 };

/**
 * @description
 * How far an arrow key moves the edge of a panel, in CSS pixels
 */
export const PANEL_RESIZE_STEP = 16;

/**
 * @description
 * How wide the toolbox is that stands between the layers and the stage, in CSS pixels
 */
export const TOOLBOX_WIDTH = 44;

/**
 * @description
 * The least width a panel leaves the stage when it is resized or opened, in CSS pixels.
 * A window too narrow for it still shows every open panel, and the stage takes what is left.
 */
export const STAGE_MIN_WIDTH = 320;

/**
 * @description
 * The least width the panels leave between them, in CSS pixels: that of the stage, and of the toolbox beside it
 */
export const MIDDLE_MIN_WIDTH = STAGE_MIN_WIDTH + TOOLBOX_WIDTH;

/**
 * @description
 * How wide a window is from which on the panels stand beside the stage, in CSS pixels. In a narrower one they lie over it.
 * It is the `md` of the style sheet.
 */
export const PANELS_BESIDE_WIDTH = 768;

/**
 * @description
 * The panels of the editor: what each is called, where it stands and the command that toggles it
 */
export const PANELS: Readonly<Record<TPanel, IPanelInfo>> = {
  [EPanel.LAYERS]: { title: "Layers", side: ESide.LEFT, command: ECommand.TOGGLE_LAYERS, widths: PANEL_WIDTHS },
  [EPanel.SHEET]: { title: "Text", side: ESide.RIGHT, command: ECommand.TOGGLE_SHEET, widths: SHEET_PANEL_WIDTHS },
  [EPanel.PROPERTIES]: { title: "Properties", side: ESide.RIGHT, command: ECommand.TOGGLE_PROPERTIES, widths: PANEL_WIDTHS },
};
