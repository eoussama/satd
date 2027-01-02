import type { IProject } from "../types/project.type.ts";

import { useProjectStore } from "../../state/project.state.ts";
import { copyPicture } from "../background/picture.helper.ts";
import { EBackground } from "../enums/background.enum.ts";
import { showAndKeep } from "../project/show.helper.ts";
import { deletePicture } from "../storage/pictures.helper.ts";
import { endWork } from "../tabs/show.helper.ts";
import { findWork } from "../tabs/work.helper.ts";
import { findCanvas } from "../utils/focus.ts";
import { isAtStart } from "./shown.helper.ts";



/**
 * @description
 * The ids of the projects that are being begun, which takes as long as the browser takes to copy a picture
 */
const beginning = new Set<string>();

/**
 * @description
 * Begin a project, unless the start page does not wait for that anymore
 *
 * @param id - The id of the project
 * @param project - What it begins with
 * @param picture - What the browser keeps a picture under that it is laid over, or nothing
 * @returns A promise that settles with whether the project shows
 */
async function begin(id: string, project: IProject, picture: string | undefined): Promise<boolean> {
  // Whoever went elsewhere meanwhile, or put the start page away, has begun something else, which is not to be lost.
  const isWaiting = (): boolean => useProjectStore.getState().id === id && isAtStart();

  if (!isWaiting()) {
    return false;
  }

  if (picture !== undefined) {
    await copyPicture(picture, id);

    if (!isWaiting()) {
      // It is none of what was begun in place of this, unless that lies over a picture of its own by now.
      if (findWork(id)?.view.background.kind !== EBackground.PICTURE) {
        await deletePicture(id);
      }

      return false;
    }
  }

  endWork();

  const kept = showAndKeep(id, project);

  // The canvas is there once the page is gone, which React sees to first.
  requestAnimationFrame(() => findCanvas()?.focus({ preventScroll: true }));
  await kept;

  return true;
}

/**
 * @description
 * Begin the project of the tab that is on with something that is there already, as a template is. It is kept in the browser at once, as one that was made by hand
 * is by then, and the canvas has the keys.
 *
 * @param id - The id of the project, which was on as it was asked for, under the start page
 * @param project - What it begins with
 * @param picture - What the browser keeps a picture of the user's own under that it is laid over, nothing unless given
 * @returns A promise that settles with whether the project shows
 */
export async function beginWith(id: string, project: IProject, picture?: string): Promise<boolean> {
  // Of two that are asked for one after the other the first begins, and the picture of the second is not laid behind it.
  if (beginning.has(id)) {
    return false;
  }

  beginning.add(id);

  return begin(id, project, picture).finally(() => beginning.delete(id));
}
