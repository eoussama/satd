import type { TNullable } from "@eoussama/core";

import type { IProject } from "../types/project.type.ts";
import type { IFileTie } from "../types/tie.type.ts";

import { writeProject } from "../storage/projects.helper.ts";
import { noteKept } from "../tabs/work.helper.ts";
import { announceUnkept } from "./failure.helper.ts";
import { readProjectMark } from "./mark.helper.ts";
import { showProject } from "./session.helper.ts";
import { snapshotProject } from "./snapshot.helper.ts";
import { keepTie } from "./tie.helper.ts";



/**
 * @description
 * Show a project that comes from elsewhere, as from a file or a template, and keep it at once and not at its first change: it is someone's work, already.
 * It shows before it is kept, so whatever is done with it meanwhile is done with it, and not with what was there before.
 *
 * @param id - The id it goes by
 * @param project - What it holds
 * @param tie - What ties it to a file, nothing unless given
 * @returns A promise that settles once the browser has kept the project, or was said not to have
 */
export async function showAndKeep(id: string, project: IProject, tie: TNullable<IFileTie> = null): Promise<void> {
  showProject(id, project, tie);

  // What the project holds is noted before the browser is asked, so that what changes while the browser writes is still to be kept.
  const mark = readProjectMark();
  const [error, summary] = await writeProject(id, snapshotProject(), Date.now());

  if (error === null) {
    noteKept(summary, mark);
  }
  else {
    announceUnkept(error.failure, id);
  }

  // It is tied to the file whether the browser keeps it or not: another project that is open and was tied to it no longer is.
  if (tie !== null) {
    await keepTie(id, tie);
  }
}
