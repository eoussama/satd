import type { IProjectState } from "../types/state/project-state.type.ts";

import { t } from "@satd/language";
import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { renameDocument } from "../document/document.helper.ts";



/**
 * @description
 * Tell what the project that is on is called where something is done with it. A prefab is kept and edited as a project is, and is called a prefab all the same.
 *
 * @param state - What is kept of the project that is on
 * @returns The word
 */
export function toProjectWord(state: Pick<IProjectState, "prefab">): "prefab" | "project" {
  return state.prefab === null ? "project" : "prefab";
}

/**
 * @description
 * Rename the project or the prefab that is on, as one step, which has the name the File menu has for it
 *
 * @param name - The name as it was typed
 */
export function renameProject(name: string): void {
  useDocumentStore.getState().change(t(toProjectWord(useProjectStore.getState()) === "prefab" ? "project.renamePrefab" : "project.renameProject"), document => renameDocument(document, name));
}
