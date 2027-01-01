import type { TCommand } from "../enums/command.enum.ts";
import type { TTabMark } from "../enums/tab-mark.enum.ts";

import { t } from "@satd/language";
import { ECommand } from "../enums/command.enum.ts";
import { ETabMark } from "../enums/tab-mark.enum.ts";



/**
 * @description
 * How many of the tabs that were closed can be opened again. What the window has of each stays with it, its whole history included.
 */
export const CLOSED_TABS_KEPT = 10;

/**
 * @description
 * The least width of a tab, in pixels: its name still has the room of a short word beside the pin or the cross. The strip scrolls once they have less.
 * It is that of the classes of a tab, whose greatest width the names of most projects do not reach.
 */
export const TAB_MIN_WIDTH = 80;

/**
 * @description
 * The least width of the field a project is renamed in on its tab, in pixels
 */
export const TAB_FIELD_WIDTH = 120;

/**
 * @description
 * How far the pointer moves with a tab pressed before it takes the tab along, in pixels
 */
export const TAB_DRAG_THRESHOLD = 5;

/**
 * @description
 * How near an end of the strip a tab is dragged to for the strip to scroll that way, in pixels
 */
export const TAB_EDGE = 32;

/**
 * @description
 * How far the strip scrolls each frame while a tab is held at its end, in pixels
 */
export const TAB_SCROLL_STEP = 8;

/**
 * @description
 * The id of the element the project of the tab that is on shows in
 */
export const TAB_PANEL_ID = "project";

/**
 * @description
 * What a screen reader is told of each mark of a tab, after the name of the project
 */
export const TAB_MARK_WORDS: Readonly<Record<TTabMark, string>> = {
  [ETabMark.AWAY]: t("tab.openInAnotherWindow"),
  [ETabMark.UNKEPT]: t("tab.notSavedAnywhere"),
  [ETabMark.BEHIND]: t("tab.itsFileIsBehind"),
};

/**
 * @description
 * The commands that go to a tab by its place, from the first tab to the eighth
 */
export const PLACE_COMMANDS: ReadonlyArray<TCommand> = [
  ECommand.PROJECT_1,
  ECommand.PROJECT_2,
  ECommand.PROJECT_3,
  ECommand.PROJECT_4,
  ECommand.PROJECT_5,
  ECommand.PROJECT_6,
  ECommand.PROJECT_7,
  ECommand.PROJECT_8,
];
