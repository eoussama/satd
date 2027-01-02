import type { TCommand } from "../enums/command.enum.ts";
import type { TPanel } from "../enums/panel.enum.ts";
import type { ISettings } from "../types/settings.type.ts";

import { MIDDLE_MIN_WIDTH, PANELS, PANELS_BESIDE_WIDTH, SHEET_PANEL_WIDTHS, SIDE_PANEL_WIDTHS, TOOLBOX_WIDTH } from "../consts/panel.const.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { ESheetTab } from "../enums/sheet-tab.enum.ts";



/**
 * @description
 * Tell which command closes a panel, and opens it again as it was left. The text and the Pawn code share one, and each has a command of its own.
 *
 * @param settings - The settings, which tell how the panel was left
 * @param panel - The panel
 * @returns The id of the command
 */
export function getPanelCommand(settings: ISettings, panel: TPanel): TCommand {
  if (panel === EPanel.SIDE) {
    return ECommand.TOGGLE_SIDE;
  }

  return settings.editor.sheetTab === ESheetTab.PAWN ? ECommand.TOGGLE_PAWN : ECommand.TOGGLE_SHEET;
}

/**
 * @description
 * Tell how narrow the side panel gets for the stage and the text: as wide as it starts, since its fields have no room to spare,
 * so it only gives back what the user made it wider by
 *
 * @param settings - The settings, which tell how it was left
 * @returns Its width, in CSS pixels
 */
function getLeastSide(settings: ISettings): number {
  return Math.min(settings.panels[EPanel.SIDE].width, SIDE_PANEL_WIDTHS.initial);
}

/**
 * @description
 * Tell how wide each panel shows in a window: as wide as it was left, unless the stage would have less than its least width.
 * The text then gives way first, down to its narrowest, and the side panel after it. Both are as wide as they were left again in a window with the room,
 * and in one so narrow that they lie over the stage, where they take nothing from it.
 *
 * @param settings - The settings, which tell how each panel was left
 * @param windowWidth - How wide the window is, in CSS pixels
 * @param taken - How much of that the help takes at the other side of the stage, in CSS pixels, nothing unless given
 * @returns How wide each panel shows, in CSS pixels
 */
export function fitPanels(settings: ISettings, windowWidth: number, taken: number = 0): Readonly<Record<TPanel, number>> {
  const { [EPanel.SHEET]: sheet, [EPanel.SIDE]: side } = settings.panels;
  const room = windowWidth < PANELS_BESIDE_WIDTH ? Number.POSITIVE_INFINITY : windowWidth - MIDDLE_MIN_WIDTH - taken;
  const sheetWidth = Math.max(SHEET_PANEL_WIDTHS.min, Math.min(sheet.width, room - (side.collapsed ? 0 : side.width)));
  const sideWidth = Math.max(getLeastSide(settings), Math.min(side.width, room - (sheet.collapsed ? 0 : sheetWidth)));

  return { [EPanel.SHEET]: sheetWidth, [EPanel.SIDE]: sideWidth };
}

/**
 * @description
 * Tell the widest a panel can be made in a window: as wide as a panel can be,
 * or less where that would leave the stage, beside the other panel as it shows, less than its least width.
 * It is never below the narrowest a panel can be. Where the panels lie over the stage it leaves the toolbox alone uncovered.
 *
 * @param settings - The settings, which tell how the other panel was left
 * @param panel - The panel to resize
 * @param windowWidth - How wide the window is, in CSS pixels
 * @param taken - How much of that the help takes at the other side of the stage, in CSS pixels, nothing unless given
 * @returns The widest the panel can be made, in CSS pixels
 */
export function getMaxPanelWidth(settings: ISettings, panel: TPanel, windowWidth: number, taken: number = 0): number {
  const { max, min } = PANELS[panel].widths;
  const other = panel === EPanel.SIDE ? EPanel.SHEET : EPanel.SIDE;
  const beside = settings.panels[other].collapsed ? 0 : fitPanels(settings, windowWidth, taken)[other];
  const kept = windowWidth < PANELS_BESIDE_WIDTH ? TOOLBOX_WIDTH : MIDDLE_MIN_WIDTH + beside + taken;

  return Math.max(min, Math.min(max, windowWidth - kept));
}

/**
 * @description
 * Check if a window has room for the text and the side panel beside the stage, both as narrow as they get for it
 *
 * @param settings - The settings, which tell how the side panel was left
 * @param windowWidth - How wide the window is, in CSS pixels
 * @param taken - How much of that the help takes at the other side of the stage, in CSS pixels, nothing unless given
 * @returns True if both can be open, false if the one has to give way to the other
 */
export function hasRoomForBoth(settings: ISettings, windowWidth: number, taken: number = 0): boolean {
  return MIDDLE_MIN_WIDTH + SHEET_PANEL_WIDTHS.min + getLeastSide(settings) + taken <= windowWidth;
}
