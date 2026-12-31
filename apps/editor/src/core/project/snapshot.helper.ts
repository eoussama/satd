import type { TNullable } from "@eoussama/core";
import type { IPrefabMark } from "@satd/prefab";

import type { IProject } from "../types/project.type.ts";
import type { ITabWork } from "../types/tab.type.ts";

import { useProjectStore } from "../../state/project.state.ts";
import { countOn } from "../prefab/taken.helper.ts";
import { readKeptText } from "../sheet/engine.helper.ts";
import { readWork } from "../tabs/work.helper.ts";
import { isSameContent, readProjectMark } from "./mark.helper.ts";
import { createProject } from "./project.helper.ts";



/**
 * @description
 * Tell what is to be kept of the prefab a project is as it is now: another version of it when what a copy follows was changed since the browser last kept it
 *
 * @param work - What the window has of the project
 * @returns What is kept of the prefab, or null for a project that is none
 */
function readPrefabMark(work: ITabWork): TNullable<IPrefabMark> {
  const { document: { history }, project: { kept, prefab } } = work;

  return kept === null ? prefab : countOn(prefab, kept.document, history.present.state);
}

/**
 * @description
 * Make the project of what a window has of it now: the document, and beside it what is hidden and locked,
 * the target screen, the camera, what the screen shows behind the TextDraws, the color what a player points at takes, the custom models,
 * how the project is exported,
 * the text it is written as, and what is kept of the prefab it is.
 * It is what is kept in the browser and saved to a file.
 *
 * @param aside - What the window has of a project whose tab is not on, or null for the one being edited, which it is unless given
 * @returns The project as it is now
 */
export function snapshotProject(aside: TNullable<ITabWork> = null): IProject {
  // The text of the one being edited is brought to its document in the stores, before anything is read from them.
  const sheet = readKeptText(aside);
  const work = aside ?? readWork();
  const { customs: { customs }, document: { history, hidden, locked }, exported: { settings }, view: { screen, camera, background, hoverColor, hoverNamed } } = work;

  return createProject(history.present.state, {
    hidden,
    locked,
    screen,
    camera,
    background,
    hoverColor,
    hoverNamed,
    customs,
    export: settings,
    sheet,
    prefab: readPrefabMark(work),
  });
}

/**
 * @description
 * Check if the browser keeps a project, which it does from the first time the project was kept
 *
 * @param id - The id of the project, which is the one being edited unless given
 * @returns True if the project is among those the browser keeps, false otherwise
 */
export function isProjectKept(id: string = useProjectStore.getState().id): boolean {
  const { projects } = useProjectStore.getState();

  return projects.some(project => project.id === id);
}

/**
 * @description
 * Check if the file a project is tied to is behind: the project has changed since the file was read or written.
 * Where the project is looked at from does not count. A project with no file has none to be behind.
 *
 * @param work - What the window has of the project, which is the one being edited unless given
 * @returns True if the file does not hold the project as it is now, false otherwise
 */
export function isFileBehind(work: ITabWork = readWork()): boolean {
  const { file } = work.project;

  return file !== null && !isSameContent(readProjectMark(work), file.mark);
}

/**
 * @description
 * Check if there is still something to ask about the file a project is tied to: it is behind,
 * and the user did not choose to leave it so with the project as it is now
 *
 * @param work - What the window has of the project, which is the one being edited unless given
 * @returns True if closing the project would leave the file behind without the user having said so, false otherwise
 */
export function isFileUnsettled(work: ITabWork = readWork()): boolean {
  const { file } = work.project;

  return isFileBehind(work) && !(file !== null && file.left !== null && isSameContent(readProjectMark(work), file.left));
}
