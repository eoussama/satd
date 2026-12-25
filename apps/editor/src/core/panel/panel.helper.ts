import type { TPanel } from "../enums/panel.enum.ts";
import type { TSide } from "../enums/side.enum.ts";
import type { ISettings } from "../types/settings.type.ts";

import { PANEL_WIDTHS, PANELS, SHEET_PANEL_WIDTHS, STAGE_MIN_WIDTH } from "../consts/panel.const.ts";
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
 * List the panels that are open, in the order they stand in the window
 *
 * @param settings - The settings, which tell how each panel was left
 * @returns The open panels
 */
function listOpen(settings: ISettings): Array<TPanel> {
  return Object.values(EPanel).filter(panel => !settings.panels[panel].collapsed);
}

/**
 * @description
 * Tell how wide each panel shows in a window: as wide as it was left, unless the panel of the text is open and the stage would have
 * less than its least width. The text then gives way first, down to its narrowest, and the layers after it. The properties never do,
 * whose fields have no room to spare. All are as wide as they were left again in a window with the room.
 *
 * @param settings - The settings, which tell how each panel was left
 * @param windowWidth - How wide the window is, in CSS pixels
 * @returns How wide each panel shows, in CSS pixels
 */
export function fitPanels(settings: ISettings, windowWidth: number): Readonly<Record<TPanel, number>> {
  const open = listOpen(settings);
  const widths = { [EPanel.LAYERS]: settings.panels[EPanel.LAYERS].width, [EPanel.SHEET]: settings.panels[EPanel.SHEET].width, [EPanel.PROPERTIES]: settings.panels[EPanel.PROPERTIES].width };
  let over = open.reduce((sum, panel) => sum + widths[panel], 0) + STAGE_MIN_WIDTH - windowWidth;

  if (!open.includes(EPanel.SHEET)) {
    return widths;
  }

  for (const panel of [EPanel.SHEET, EPanel.LAYERS].filter(candidate => open.includes(candidate))) {
    const given = Math.max(0, Math.min(over, widths[panel] - PANELS[panel].widths.min));

    widths[panel] -= given;
    over -= given;
  }

  return widths;
}

/**
 * @description
 * Tell the widest a panel can be made in a window: as wide as a panel can be,
 * or less where that would leave the stage, beside the other open panels as they show, less than its least width.
 * It is never below the narrowest a panel can be.
 *
 * @param settings - The settings, which tell how the other panels were left
 * @param panel - The panel to resize
 * @param windowWidth - How wide the window is, in CSS pixels
 * @returns The widest the panel can be made, in CSS pixels
 */
export function getMaxPanelWidth(settings: ISettings, panel: TPanel, windowWidth: number): number {
  const { max, min } = PANELS[panel].widths;
  const shown = fitPanels(settings, windowWidth);
  const others = listOpen(settings).filter(other => other !== panel).reduce((sum, other) => sum + shown[other], 0);

  return Math.max(min, Math.min(max, windowWidth - STAGE_MIN_WIDTH - others));
}

/**
 * @description
 * Find the panels to close for the text to open in a window that has no room for it beside them, even with it and the layers
 * at their narrowest: the layers first, whose TextDraws the text lists as well, and then the properties
 *
 * @param settings - The settings, which tell how the other panels were left
 * @param windowWidth - How wide the window is, in CSS pixels
 * @returns The panels to close, none in a window with the room
 */
export function findCrowding(settings: ISettings, windowWidth: number): Array<TPanel> {
  const others = listOpen(settings).filter(panel => panel !== EPanel.SHEET);
  const need = (panel: TPanel): number => panel === EPanel.LAYERS ? PANEL_WIDTHS.min : settings.panels[panel].width;
  let over = others.reduce((sum, panel) => sum + need(panel), 0) + SHEET_PANEL_WIDTHS.min + STAGE_MIN_WIDTH - windowWidth;

  return others.filter((panel) => {
    const isCrowding = over > 0;

    over -= isCrowding ? need(panel) : 0;

    return isCrowding;
  });
}
