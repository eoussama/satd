import type { TNullable } from "@eoussama/core";
import type { IRect } from "@satd/viewport";

import type { TSide } from "../enums/side.enum.ts";

import { worldToScreenRect } from "@satd/viewport";

import { useDocumentStore } from "../../state/document.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { MENU_ASIDE_WIDTH, MENU_WIDTH } from "../consts/menu.const.ts";
import { getSelectionBounds } from "../document/selection.helper.ts";
import { ESide } from "../enums/side.enum.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { getScreenRect } from "../view/units.helper.ts";



/**
 * @description
 * Find where in the window what a level of the command menu changes is: the selected TextDraws for a property of theirs,
 * and the whole of the game's screen for anything else
 *
 * @param id - The id of the level
 * @returns The rectangle, in CSS pixels of the window
 */
function findSubject(id: string): IRect {
  const { camera, screen, stage } = useViewStore.getState();
  const { history, selection } = useDocumentStore.getState();
  const bounds = id.startsWith("property:") ? getSelectionBounds(selection, history.present.state, readScreenLayout()) : null;
  const { x, y, width, height } = worldToScreenRect(camera, bounds ?? getScreenRect(screen));

  return { x: x + stage.x, y: y + stage.y, width, height };
}

/**
 * @description
 * Tell how much of a stretch of the window another one covers
 *
 * @param start - Where the one starts
 * @param end - Where it ends
 * @param from - Where the other one starts
 * @param to - Where it ends
 * @returns How much, in CSS pixels
 */
function getCover(start: number, end: number, from: number, to: number): number {
  return Math.max(0, Math.min(end, to) - Math.max(start, from));
}

/**
 * @description
 * Tell where the command menu stands for what a level of it changes to be seen as its values are gone through:
 * in the middle, where it is, while it covers none of it there, and otherwise at the side of the window where it covers less
 *
 * @param id - The id of the level
 * @param width - How wide the window is, in CSS pixels
 * @returns The side, or null for the middle
 */
export function findAside(id: string, width: number = window.innerWidth): TNullable<TSide> {
  const subject = findSubject(id);
  const [start, end] = [subject.x, subject.x + subject.width];
  const middle = (width - MENU_WIDTH) / 2;

  if (getCover(start, end, middle, middle + MENU_WIDTH) === 0) {
    return null;
  }

  return getCover(start, end, 0, MENU_ASIDE_WIDTH) <= getCover(start, end, width - MENU_ASIDE_WIDTH, width) ? ESide.LEFT : ESide.RIGHT;
}
