import type { IProjectMark } from "../types/project.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { isSameCamera } from "../view/camera.helper.ts";
import { isSameSize } from "../view/screen.helper.ts";



/**
 * @description
 * Take the mark of the project as it is now, from the stores it is edited in
 *
 * @returns What the project holds now
 */
export function readProjectMark(): IProjectMark {
  const { history, hidden, locked } = useDocumentStore.getState();
  const { screen, camera } = useViewStore.getState();

  return { document: history.present.state, hidden, locked, screen, camera };
}

/**
 * @description
 * Check if a project holds what it held at another moment, apart from where it is looked at from:
 * the same document, the same TextDraws hidden and locked, and the same target screen.
 * This is what a file is behind by, and what makes a project that was never kept worth keeping. Panning is not.
 *
 * @param first - What the project held at one moment
 * @param second - What it held at another
 * @returns True if nothing but the camera differs, false otherwise
 */
export function isSameContent(first: IProjectMark, second: IProjectMark): boolean {
  return first.document === second.document
    && first.hidden === second.hidden
    && first.locked === second.locked
    && isSameSize(first.screen, second.screen);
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
