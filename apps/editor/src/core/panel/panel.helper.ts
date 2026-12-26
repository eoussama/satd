import type { TPanel } from "../enums/panel.enum.ts";
import type { TSide } from "../enums/side.enum.ts";
import type { ISettings } from "../types/settings.type.ts";

import { MIDDLE_MIN_WIDTH, PANEL_WIDTHS, PANELS, PANELS_BESIDE_WIDTH, SHEET_PANEL_WIDTHS, TOOLBOX_WIDTH } from "../consts/panel.const.ts";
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
 * The panels in the order they give way to the stage, each with the width it keeps: the text and the layers go down to their narrowest.
 * The properties are the last, and only give back what the user made them wider by, since their fields have no room to spare.
 */
const YIELDING: ReadonlyArray<readonly [panel: TPanel, least: number]> = [
  [EPanel.SHEET, SHEET_PANEL_WIDTHS.min],
  [EPanel.LAYERS, PANEL_WIDTHS.min],
  [EPanel.PROPERTIES, PANEL_WIDTHS.initial],
];

/**
 * @description
 * Tell how wide each panel shows in a window: as wide as it was left, unless what is between the panels would have less than its least width.
 * They then give way one after the other. All are as wide as they were left again in a window with the room,
 * and in one so narrow that they lie over the stage, where they take nothing from it.
 *
 * @param settings - The settings, which tell how each panel was left
 * @param windowWidth - How wide the window is, in CSS pixels
 * @returns How wide each panel shows, in CSS pixels
 */
export function fitPanels(settings: ISettings, windowWidth: number): Readonly<Record<TPanel, number>> {
  const open = listOpen(settings);
  const widths = { [EPanel.LAYERS]: settings.panels[EPanel.LAYERS].width, [EPanel.SHEET]: settings.panels[EPanel.SHEET].width, [EPanel.PROPERTIES]: settings.panels[EPanel.PROPERTIES].width };
  let over = windowWidth < PANELS_BESIDE_WIDTH ? 0 : open.reduce((sum, panel) => sum + widths[panel], 0) + MIDDLE_MIN_WIDTH - windowWidth;

  for (const [panel, least] of YIELDING.filter(([candidate]) => open.includes(candidate))) {
    const given = Math.max(0, Math.min(over, widths[panel] - least));

    widths[panel] -= given;
    over -= given;
  }

  return widths;
}

/**
 * @description
 * Tell the widest a panel can be made in a window: as wide as a panel can be,
 * or less where that would leave what is between the panels, beside the other open ones as they show, less than its least width.
 * It is never below the narrowest a panel can be. Where the panels lie over the stage it leaves the toolbox alone uncovered.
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
  const kept = windowWidth < PANELS_BESIDE_WIDTH ? TOOLBOX_WIDTH : MIDDLE_MIN_WIDTH + others;

  return Math.max(min, Math.min(max, windowWidth - kept));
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
  let over = others.reduce((sum, panel) => sum + need(panel), 0) + SHEET_PANEL_WIDTHS.min + MIDDLE_MIN_WIDTH - windowWidth;

  return others.filter((panel) => {
    const isCrowding = over > 0;

    over -= isCrowding ? need(panel) : 0;

    return isCrowding;
  });
}
