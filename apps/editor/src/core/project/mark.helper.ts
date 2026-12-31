import type { IProjectMark } from "../types/project.type.ts";
import type { ITabWork } from "../types/tab.type.ts";

import { createDocument, isSameNamed } from "@satd/model";
import { isSameDocument } from "../document/same.helper.ts";
import { isSameExportSettings } from "../export/settings.helper.ts";
import { readWork } from "../tabs/work.helper.ts";
import { isSameBackground } from "../view/background.helper.ts";
import { isSameCamera } from "../view/camera.helper.ts";
import { isSameSize } from "../view/screen.helper.ts";



/**
 * @description
 * A document no project has
 */
const ELSE = createDocument({ name: "" });

/**
 * @description
 * Take the mark of a project as it is now
 *
 * @param work - What the window has of the project, which is the one being edited unless given
 * @returns What the project holds now
 */
export function readProjectMark(work: ITabWork = readWork()): IProjectMark {
  const { history, hidden, locked } = work.document;
  const { screen, camera, background, hoverColor, hoverNamed } = work.view;

  return {
    document: history.present.state,
    hidden,
    locked,
    screen,
    camera,
    background,
    hoverColor,
    hoverNamed,
    customs: work.customs.customs,
    export: work.exported.settings,
  };
}

/**
 * @description
 * Check if two sets hold the same ids. A set is never changed in place, so the very same set holds what it held.
 * Another set may hold it too: hiding a TextDraw and showing it again leaves a set of its own with the ids it began with.
 *
 * @param first - The ids of one set
 * @param second - The ids of another
 * @returns True if every id of one is in the other, false otherwise
 */
function isSameIds(first: ReadonlySet<string>, second: ReadonlySet<string>): boolean {
  if (first === second) {
    return true;
  }

  if (first.size !== second.size) {
    return false;
  }

  for (const id of first) {
    if (!second.has(id)) {
      return false;
    }
  }

  return true;
}

/**
 * @description
 * Check if a project holds what it held at another moment, apart from where it is looked at from:
 * the same document, the same TextDraws hidden and locked, the same target screen,
 * the same thing behind the TextDraws, the same hover color that follows the same, the same custom models, and exported the same way.
 * This is what a file is behind by, and what makes a project that was never kept worth keeping. Panning is not.
 * A document is told by which things are in it, since a change makes others and undoing it brings the first ones back. One in which nothing is other,
 * as after a step that only changed a palette of the browser, is the same.
 * What is hidden and locked is told by the ids: hidden and shown again, a TextDraw is as it was.
 *
 * @param first - What the project held at one moment
 * @param second - What it held at another
 * @returns True if nothing but the camera differs, false otherwise
 */
export function isSameContent(first: IProjectMark, second: IProjectMark): boolean {
  return isSameDocument(first.document, second.document)
    && isSameIds(first.hidden, second.hidden)
    && isSameIds(first.locked, second.locked)
    && isSameSize(first.screen, second.screen)
    && isSameBackground(first.background, second.background)
    && first.hoverColor === second.hoverColor
    && isSameNamed(first.hoverNamed ?? undefined, second.hoverNamed ?? undefined)
    && first.customs === second.customs
    && isSameExportSettings(first.export, second.export, first.document);
}

/**
 * @description
 * Check if a project holds what it held at another moment, down to where it is looked at from
 *
 * @param first - What the project held at one moment
 * @param second - What it held at another
 * @returns True if nothing differs, false otherwise
 */
export function isSameMark(first: IProjectMark, second: IProjectMark): boolean {
  return isSameContent(first, second) && isSameCamera(first.camera, second.camera);
}

/**
 * @description
 * Make the mark of something else than a project was at a moment, for what never held the project, or no longer does:
 * nothing the project is or becomes is the same as it
 *
 * @param mark - What the project held
 * @returns A mark that no other is the same as
 */
export function toOtherMark(mark: IProjectMark): IProjectMark {
  return { ...mark, document: ELSE };
}
