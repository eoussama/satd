import type { IProject } from "../types/project.type.ts";

import { useCustomStore } from "../../state/custom.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { readKeptText } from "../sheet/engine.helper.ts";
import { isSameContent, readProjectMark } from "./mark.helper.ts";
import { createProject } from "./project.helper.ts";



/**
 * @description
 * Make the project of what is being edited now: the document, and beside it what is hidden and locked,
 * the target screen, the camera, what the screen shows behind the TextDraws, the color what a player points at takes, the custom models,
 * how the project is exported,
 * and the text it is written as.
 * It is what is kept in the browser and saved to a file.
 *
 * @returns The project as it is now
 */
export function snapshotProject(): IProject {
  const sheet = readKeptText();
  const { history, hidden, locked } = useDocumentStore.getState();
  const { screen, camera, background, hoverColor } = useViewStore.getState();

  return createProject(history.present.state, {
    hidden,
    locked,
    screen,
    camera,
    background,
    hoverColor,
    customs: useCustomStore.getState().customs,
    export: useExportStore.getState().settings,
    sheet,
  });
}

/**
 * @description
 * Check if the browser keeps the project being edited, which it does from the first time the project was kept
 *
 * @returns True if the project is among those the browser keeps, false otherwise
 */
export function isProjectKept(): boolean {
  const { id, projects } = useProjectStore.getState();

  return projects.some(project => project.id === id);
}

/**
 * @description
 * Check if the file the project is tied to is behind: the project has changed since the file was read or written.
 * Where the project is looked at from does not count. A project with no file has none to be behind.
 *
 * @returns True if the file does not hold the project as it is now, false otherwise
 */
export function isFileBehind(): boolean {
  const { file } = useProjectStore.getState();

  return file !== null && !isSameContent(readProjectMark(), file.mark);
}

/**
 * @description
 * Check if there is still something to ask about the file the project is tied to: it is behind,
 * and the user did not choose to leave it so with the project as it is now
 *
 * @returns True if leaving the project would leave the file behind without the user having said so, false otherwise
 */
export function isFileUnsettled(): boolean {
  const { file } = useProjectStore.getState();

  return isFileBehind() && !(file !== null && file.left !== null && isSameContent(readProjectMark(), file.left));
}
