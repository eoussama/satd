import type { TNullable } from "@eoussama/core";

import type { IOpenedFile } from "../types/file.type.ts";
import type { IFiledProject, IProject } from "../types/project.type.ts";
import type { IFileTie } from "../types/tie.type.ts";

import { useProjectStore } from "../../state/project.state.ts";
import { readProject } from "../storage/projects.helper.ts";
import { listTies } from "../storage/ties.helper.ts";
import { findWork, listLoaded } from "../tabs/work.helper.ts";
import { hasUnkeptEdits } from "./autosave.helper.ts";
import { isSameProject } from "./content.helper.ts";
import { readProjectValue } from "./project.helper.ts";
import { snapshotProject } from "./snapshot.helper.ts";
import { isSameFile, toFileTie } from "./tie.helper.ts";



/**
 * @description
 * A project of this browser that a file is of
 */
export interface IKnownProject {

  /**
   * @description
   * The id of the project
   */
  readonly id: string;

  /**
   * @description
   * The project as this browser has it: as it is being edited when it is open
   */
  readonly project: IProject;

  /**
   * @description
   * When the project was last edited, in milliseconds since the first of January 1970
   */
  readonly changedAt: number;

  /**
   * @description
   * What ties the project to a file, or null when nothing does
   */
  readonly tie: TNullable<IFileTie>;

  /**
   * @description
   * Whether that file is the very one that is being opened
   */
  readonly isTied: boolean;
}

/**
 * @description
 * Read a project of this browser: one that is open as it is being edited, and any other as it is kept
 *
 * @param id - The id of the project
 * @returns A promise that settles with the project and when it was edited, or with null when it cannot be read
 */
async function readKnown(id: string): Promise<TNullable<Pick<IKnownProject, "project" | "changedAt">>> {
  const { id: on, projects } = useProjectStore.getState();
  const work = findWork(id);

  if (work === null) {
    const [, kept] = await readProject(id);

    return kept === null ? null : { project: kept.project, changedAt: kept.summary.updatedAt };
  }

  const listed = projects.find(project => project.id === id);
  const shown = snapshotProject(id === on ? null : work);
  const [, project] = readProjectValue(shown);

  return { project: project ?? shown, changedAt: listed === undefined || hasUnkeptEdits(id) ? Date.now() : listed.updatedAt };
}

/**
 * @description
 * Find the project of this browser that a file is of, if there is one. What says so most surely is looked at first:
 *
 * 1. The file is the very one a project is tied to: by the way back to it, or by what it holds where the browser gives none.
 * 2. The file says the id of the project it was written from. It may have been changed since, or be a copy of the file.
 * 3. A project holds just what the file does, under the same name, as when the file does not say an id.
 *
 * @param file - The file, as it was read
 * @param filed - The project it holds
 * @returns A promise that settles with the project, or with null when this browser has none of it
 */
export async function findKnownProject(file: IOpenedFile, filed: IFiledProject): Promise<TNullable<IKnownProject>> {
  // A template is begun with, and never opened: whoever edited it as a project would have it no more.
  const projects = useProjectStore.getState().projects.filter(({ isTemplate }) => isTemplate !== true);
  const [, kept] = await listTies();
  const open = listLoaded();
  const ids = new Set([...open, ...projects.map(project => project.id)]);
  // What a project that is open is tied to is what the window says, which knows of it in a browser that keeps nothing too.
  const ties = new Map(Array.from(kept ?? []).filter(([id]) => !open.includes(id) && ids.has(id)));
  const asked = toFileTie(file, filed.project);
  let found: TNullable<string> = null;

  for (const id of open) {
    const file = findWork(id)?.project.file ?? null;

    if (file !== null) {
      ties.set(id, file);
    }
  }

  for (const [id, tie] of ties) {
    if (found === null && await isSameFile(tie, asked)) {
      found = id;
    }
  }

  const isTied = found !== null;

  if (found === null && filed.id !== null && ids.has(filed.id)) {
    found = filed.id;
  }

  if (found !== null) {
    const known = await readKnown(found);

    return known === null ? null : { ...known, id: found, tie: ties.get(found) ?? null, isTied };
  }

  const { name, textdraws } = filed.project.document;

  for (const { id } of projects.filter(project => project.name === name && project.count === textdraws.length)) {
    const known = await readKnown(id);

    if (known !== null && isSameProject(known.project, filed.project)) {
      return { ...known, id, tie: ties.get(id) ?? null, isTied };
    }
  }

  return null;
}
