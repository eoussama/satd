import type { IProject } from "../types/project.type.ts";

import { useProjectStore } from "../../state/project.state.ts";
import { copyPicture } from "../background/picture.helper.ts";
import { showProject } from "../project/session.helper.ts";
import { writeProject } from "../storage/projects.helper.ts";
import { endWork } from "../tabs/show.helper.ts";
import { findCanvas } from "../utils/focus.ts";



/**
 * @description
 * Begin the project of the tab that is on with something that is there already, as a template is. It is kept in the browser at once, as one that was made by hand
 * is by then, and the canvas has the keys.
 *
 * @param id - The id of the project, which was on as it was asked for. Whoever went elsewhere meanwhile has begun something else.
 * @param project - What it begins with
 * @param picture - What the browser keeps a picture of the user's own under that it is laid over, nothing unless given
 * @returns A promise that settles with whether the project shows
 */
export async function beginWith(id: string, project: IProject, picture?: string): Promise<boolean> {
  if (useProjectStore.getState().id !== id) {
    return false;
  }

  endWork();

  if (picture !== undefined) {
    await copyPicture(picture, id);
  }

  const [, summary] = await writeProject(id, project, Date.now());

  if (useProjectStore.getState().id !== id) {
    return false;
  }

  if (summary !== null) {
    useProjectStore.getState().keep(summary, null);
  }

  showProject(id, project);
  // The canvas is there once the page is gone, which React sees to first.
  requestAnimationFrame(() => findCanvas()?.focus({ preventScroll: true }));

  return true;
}
