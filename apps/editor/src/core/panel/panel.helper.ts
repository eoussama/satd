import type { TPanel } from "../enums/panel.enum.ts";
import type { TSide } from "../enums/side.enum.ts";
import type { ISettings } from "../types/settings.type.ts";

import { PANEL_MAX_WIDTH, PANEL_MIN_WIDTH, STAGE_MIN_WIDTH } from "../consts/panel.const.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { ESide } from "../enums/side.enum.ts";



/**
 * @description
 * Tell how wide a panel is while its edge is dragged.
 * The edge is the one toward the stage, so dragging to the right widens a panel at the left and narrows one at the right.
 *
 * @param side - The side of the stage the panel stands at
 * @param width - How wide the panel was when the drag began, in CSS pixels
 * @param distance - How far the pointer has gone to the right since, in CSS pixels, which is below zero to the left
 * @returns The width the drag asks for, which may be one a panel cannot have
 */
export function getDraggedWidth(side: TSide, width: number, distance: number): number {
  return side === ESide.LEFT ? width + distance : width - distance;
}

/**
 * @description
 * Tell the widest a panel can be made in a window: as wide as a panel can be,
 * or less where that would leave the stage, beside the other panel if it is open, less than its least width.
 * It is never below the narrowest a panel can be.
 *
 * @param settings - The settings, which tell how the other panel was left
 * @param panel - The panel to resize
 * @param windowWidth - How wide the window is, in CSS pixels
 * @returns The widest the panel can be made, in CSS pixels
 */
export function getMaxPanelWidth(settings: ISettings, panel: TPanel, windowWidth: number): number {
  const other = settings.panels[panel === EPanel.LAYERS ? EPanel.PROPERTIES : EPanel.LAYERS];
  const room = windowWidth - STAGE_MIN_WIDTH - (other.collapsed ? 0 : other.width);

  return Math.max(PANEL_MIN_WIDTH, Math.min(PANEL_MAX_WIDTH, room));
}
