import type { THalf } from "../enums/half.enum.ts";
import type { TPanel } from "../enums/panel.enum.ts";
import type { IHalfInfo, IPanelInfo, IPanelWidths } from "../types/panel.type.ts";

import { t } from "@satd/language";
import { ECommand } from "../enums/command.enum.ts";
import { EHalf } from "../enums/half.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";



/**
 * @description
 * How wide the side panel is until the user resizes it, in CSS pixels
 */
export const PANEL_DEFAULT_WIDTH = 264;

/**
 * @description
 * The narrowest the side panel can be made, in CSS pixels
 */
export const PANEL_MIN_WIDTH = 200;

/**
 * @description
 * The widest the side panel can be made, in CSS pixels
 */
export const PANEL_MAX_WIDTH = 480;

/**
 * @description
 * How wide the side panel can be
 */
export const SIDE_PANEL_WIDTHS: IPanelWidths = { initial: PANEL_DEFAULT_WIDTH, min: PANEL_MIN_WIDTH, max: PANEL_MAX_WIDTH };

/**
 * @description
 * How wide the panel of the text can be. It starts with room for the lines of a rule and the numbers of the lines before them,
 * is never too narrow for the longest property with a color, and is made as wide as the window lets it.
 */
export const SHEET_PANEL_WIDTHS: IPanelWidths = { initial: 380, min: 280, max: 1600 };

/**
 * @description
 * How far an arrow key moves the edge of a panel, and the line between the halves of the side panel, in CSS pixels
 */
export const PANEL_RESIZE_STEP = 16;

/**
 * @description
 * The least height a half of the side panel has while it is open, in CSS pixels: its header, and room for a few fields,
 * or for the search and three rows under it
 */
export const HALF_MIN_HEIGHT = 160;

/**
 * @description
 * How little of the height has to be left to a half for it to collapse as the line between the two is dragged, in CSS pixels:
 * about halfway between the least height it has and its header alone
 */
export const HALF_COLLAPSE_HEIGHT = 96;

/**
 * @description
 * How much of the height the properties have until the user shares it otherwise: as much as the layers
 */
export const HALF_DEFAULT_SHARE = 0.5;

/**
 * @description
 * How wide the toolbox is that stands at the left of the stage, in CSS pixels
 */
export const TOOLBOX_WIDTH = 44;

/**
 * @description
 * How far what opens for something in a panel stands from that panel, and how near it comes to what it was opened with
 * where the window has no room for that, in CSS pixels
 */
export const BESIDE_OFFSETS = { panel: 8, near: 12 } as const;

/**
 * @description
 * The least width a panel leaves the stage when it is resized or opened, in CSS pixels.
 * A window too narrow for it still shows every open panel, and the stage takes what is left.
 */
export const STAGE_MIN_WIDTH = 320;

/**
 * @description
 * The least width the panels leave beside them, in CSS pixels: that of the stage, and of the toolbox at its left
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
 * The panels of the editor: what each is called and how wide it can be
 */
export const PANELS: Readonly<Record<TPanel, IPanelInfo>> = {
  [EPanel.SHEET]: { title: t("panel.textPanel"), resize: t("panel.resizeTheTextPanel"), width: t("panel.widthOfTheTextPanel"), widths: SHEET_PANEL_WIDTHS },
  [EPanel.SIDE]: { title: t("panel.sidePanel"), resize: t("panel.resizeTheSidePanel"), width: t("panel.widthOfTheSidePanel"), widths: SIDE_PANEL_WIDTHS },
};

/**
 * @description
 * The halves of the side panel, from the top: what each is called, and the command that collapses it and opens it again
 */
export const HALVES: Readonly<Record<THalf, IHalfInfo>> = {
  [EHalf.PROPERTIES]: { title: t("panel.properties"), command: ECommand.TOGGLE_PROPERTIES },
  [EHalf.LAYERS]: { title: t("panel.layers"), command: ECommand.TOGGLE_LAYERS },
};
