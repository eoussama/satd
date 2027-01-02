import type { IDocument } from "@satd/model";
import type { IFakeIndexedDb } from "./indexeddb.ts";

import { createDocument, createTextDraw } from "@satd/model";
import { PROJECT_STORAGE_KEY, TABS_STORAGE_KEY } from "../core/consts/storage-prefix.const.ts";
import { addTextDraw } from "../core/document/document.helper.ts";
import { createProject } from "../core/project/project.helper.ts";
import { restoreSession, showProject } from "../core/project/session.helper.ts";
import { writeProject } from "../core/storage/projects.helper.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { useProjectStore } from "../state/project.state.ts";
import { useTabsStore } from "../state/tabs.state.ts";



/**
 * @description
 * Have the browser keep projects with a TextDraw each, and open the session with all of them on tabs, the first on.
 * Each is called by its id and was kept at a time of its own, from 1000 on. The browser has to be one of createFakeIndexedDb by then.
 *
 * @param ids - The ids of the projects
 * @returns A promise that settles once the first shows
 */
export async function openTabs(...ids: ReadonlyArray<string>): Promise<void> {
  for (const [index, id] of ids.entries()) {
    await writeProject(id, createProject(createDocument({ name: id, textdraws: [createTextDraw({ id: "a", name: "A" })] })), 1000 + index);
  }

  // What the window itself was left with would come before it.
  sessionStorage.clear();
  localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify(ids[0]));
  localStorage.setItem(TABS_STORAGE_KEY, JSON.stringify({ tabs: ids.map(id => ({ id, name: id, isAway: false, isBehind: false, isNew: false, isPinned: false })), closed: [] }));
  await restoreSession();
}

/**
 * @description
 * Leave the project that is on for another, which opens on a tab of its own, with nothing the browser keeps in between
 *
 * @param document - The document of the other, whose name is the id of the project
 */
export function leaveFor(document: IDocument): void {
  showProject(document.name, createProject(document));
}

/**
 * @description
 * Read what the tabs are called, from the first to the last
 *
 * @returns The names
 */
export function readTabNames(): Array<string> {
  return useTabsStore.getState().tabs.map(tab => tab.name);
}

/**
 * @description
 * Read which project is on
 *
 * @returns Its id
 */
export function readOnTab(): string {
  return useProjectStore.getState().id;
}

/**
 * @description
 * Add a TextDraw to the project that is on, as one step
 *
 * @param id - The id of the TextDraw
 */
export function addToTab(id: string): void {
  useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id.toUpperCase() })));
}

/**
 * @description
 * Read the ids of the TextDraws of the project that is on
 *
 * @returns The ids, in the order of the document
 */
export function readTabIds(): Array<string> {
  return useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.id);
}

/**
 * @description
 * Count the TextDraws the browser keeps of a project
 *
 * @param fake - The browser's storage
 * @param id - The id of the project
 * @returns How many, or nothing when the browser keeps no such project
 */
export function readKeptCount(fake: IFakeIndexedDb, id: string): number | undefined {
  return (fake.databases.get("satd")?.get("projects")?.get(id) as { count: number } | undefined)?.count;
}
