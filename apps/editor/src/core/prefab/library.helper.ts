import type { TNullable } from "@eoussama/core";

import type { IKnownPrefab } from "../types/prefab.type.ts";
import type { IProject } from "../types/project.type.ts";
import type { IProjectSummary } from "../types/storage.type.ts";

import { usePrefabStore } from "../../state/prefab.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { listKeptPrefabs } from "../project/kind.helper.ts";
import { createProject } from "../project/project.helper.ts";
import { readProject } from "../storage/projects.helper.ts";
import { followEverywhere } from "./follow.helper.ts";
import { readPrefabs } from "./known.helper.ts";



/*
 * The prefabs of this browser.
 *
 * Each is kept as a project is, among them and with the same care, and only says besides that it is a prefab: so it opens on a tab, is kept as it is edited,
 * is edited in one window at a time, is put aside as a window closes and is brought back as any project is. The lists of projects leave it out.
 * The store of the prefabs has what is in each. It goes by the list of what the browser keeps, which every window has as it is, whoever kept something.
 */

/**
 * @description
 * Take a project as the prefab it is
 *
 * @param id - The id of the project
 * @param project - The project
 * @returns The prefab, or null when the project is none
 */
export function toPrefab(id: string, project: IProject): TNullable<IKnownPrefab> {
  const { document, editor: { background, customs, hidden, hoverColor, hoverNamed = null, locked, prefab, screen } } = project;

  return prefab === undefined ? null : { id, document, customs, screen, background, hoverColor, hoverNamed, hidden, locked, ...prefab };
}

/**
 * @description
 * Make the project a prefab is kept as
 *
 * @param prefab - The prefab
 * @returns The project, which says no camera, no text and nothing of how it is exported
 */
export function toPrefabProject(prefab: IKnownPrefab): IProject {
  const { background, customs, document, hidden, hoverColor, hoverNamed, locked, origin, screen, shaped, version } = prefab;

  return createProject(document, { hidden, locked, screen, background, hoverColor, hoverNamed, customs, prefab: { version, shaped, origin } });
}

/**
 * @description
 * Read a prefab the browser keeps and take it in, and have its copies follow it when it is another version than the one that was known.
 * One that was kept again or deleted meanwhile is left to whoever hears of that.
 *
 * @param summary - What the list says of it
 * @returns A promise that settles once it is taken in
 */
async function take(summary: IProjectSummary): Promise<void> {
  const { id } = summary;
  const [error, kept] = await readProject(id);
  const { fail, put } = usePrefabStore.getState();

  if (!useProjectStore.getState().projects.includes(summary)) {
    return;
  }

  const prefab = kept === null ? null : toPrefab(id, kept.project);

  if (prefab !== null) {
    const known = readPrefabs().get(id);

    put(prefab);

    if (known !== undefined && known.version !== prefab.version) {
      await followEverywhere(prefab, known);
    }
  }
  else if (error?.failure === EStorageFailure.UNREADABLE) {
    fail(id);
  }
}

/**
 * @description
 * Have the store of the prefabs hold what the browser keeps of them, for as long as the editor shows
 *
 * @returns Stops the watching
 */
export function watchLibrary(): () => void {
  let taken: ReadonlyArray<IProjectSummary> = [];

  /**
   * @description
   * Take in what is new in the list of what the browser keeps, and forget what is gone
   *
   * @param projects - The list
   */
  const follow = (projects: ReadonlyArray<IProjectSummary>): void => {
    const listed = listKeptPrefabs(projects);
    const ids = new Set(listed.map(({ id }) => id));

    taken.filter(({ id }) => !ids.has(id)).forEach(({ id }) => usePrefabStore.getState().forget(id));
    listed.filter(summary => !taken.includes(summary)).forEach(summary => void take(summary));
    taken = listed;
  };

  follow(useProjectStore.getState().projects);

  return useProjectStore.subscribe(({ projects }, before) => projects !== before.projects && follow(projects));
}
