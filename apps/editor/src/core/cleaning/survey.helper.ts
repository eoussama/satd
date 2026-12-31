import type { TResult } from "@eoussama/core";

import type { IStorageSurvey, ITally, IUses } from "../types/cleaning.type.ts";

import { toError, tryCatch } from "@eoussama/core";
import { findArchivePath } from "@satd/game";
import { useTabsStore } from "../../state/tabs.state.ts";
import { NEW_PICTURE_ID } from "../consts/background.const.ts";
import { PENDING_STORAGE_KEY } from "../consts/storage.const.ts";
import { getGameClient } from "../game/client.helper.ts";
import { parseProject } from "../project/project.helper.ts";
import { listCustomFiles } from "../storage/customs.helper.ts";
import { readGameIndex } from "../storage/game.helper.ts";
import { listPictures } from "../storage/pictures.helper.ts";
import { countProjects, listProjects, readProjectRecord } from "../storage/projects.helper.ts";
import { listStorage } from "../storage/storage.helper.ts";
import { listTies } from "../storage/ties.helper.ts";
import { listProjectUses, listWindowUses, mergeUses } from "./uses.helper.ts";



/**
 * @description
 * Count some sizes
 *
 * @param sizes - The size of each thing, in bytes
 * @returns How many things there are, and how many bytes they are together
 */
function tally(sizes: Iterable<number>): ITally {
  const list = Array.from(sizes);

  return { count: list.length, bytes: list.reduce((sum, size) => sum + size, 0) };
}

/**
 * @description
 * What the projects of the browser are and use together
 */
interface IProjectSurvey {

  /**
   * @description
   * Their ids
   */
  readonly ids: ReadonlySet<string>;

  /**
   * @description
   * How much they are
   */
  readonly tally: ITally;

  /**
   * @description
   * What each of them uses
   */
  readonly uses: ReadonlyArray<IUses>;

  /**
   * @description
   * Whether every one of them could be read. What one that could not be uses is not known.
   */
  readonly isWhole: boolean;
}

/**
 * @description
 * Look at every project the browser keeps, one after the other
 *
 * @returns A promise that settles with what they are and use, or rejects when the storage cannot be read
 */
async function surveyProjects(): Promise<IProjectSurvey> {
  const [error, projects] = await listProjects();
  const [uncounted, count] = await countProjects();

  if (error !== null || uncounted !== null) {
    throw error ?? uncounted;
  }

  const sizes: Array<number> = [];
  const uses: Array<IUses> = [];

  for (const { id } of projects) {
    const [, record] = await readProjectRecord(id);
    const [, project] = record === null ? [null, null] : parseProject(record.project);

    if (record !== null) {
      sizes.push(record.project.length);
    }

    if (project !== null) {
      uses.push(listProjectUses(project));
    }
  }

  // What a newer version of the editor kept is counted and not listed, and what a window put aside as it was left may still have to be moved here.
  return { ids: new Set(projects.map(project => project.id)), tally: tally(sizes), uses, isWhole: uses.length === count && listStorage(PENDING_STORAGE_KEY).length === 0 };
}

/**
 * @description
 * Look at everything the browser keeps of the editor's: how much each thing takes, and what of it nothing uses anymore.
 * What this window can still undo or bring back counts as used, and so does whatever a project may use that cannot be read.
 *
 * @returns A promise that settles with what was found, or with the error that kept the storage from being read
 */
export async function surveyStorage(): Promise<TResult<Error, IStorageSurvey>> {
  const [error, survey] = await tryCatch<Error, IStorageSurvey>(async () => {
    const projects = await surveyProjects();
    const uses = mergeUses([...projects.uses, ...listWindowUses()]);
    const { closed, tabs } = useTabsStore.getState();
    // The picture for new projects is of none, and goes with the settings alone.
    const ids = new Set([NEW_PICTURE_ID, ...projects.ids, ...[...tabs, ...closed].map(tab => tab.id)]);
    const [[, index], [, customs], [, pictures], [, ties]] = await Promise.all([readGameIndex(), listCustomFiles(), listPictures(), listTies()]);
    const files = index?.files ?? [];
    const taken = files.filter(file => findArchivePath(file.path) !== null);

    // Which files are of a model is told by the game's own definitions, which the worker reads. One that cannot tell has none to let go of.
    const [, spare] = taken.length === 0 || !projects.isWhole
      ? [null, null]
      : await tryCatch(async () => getGameClient().unused(Array.from(uses.models), Array.from(uses.libraries)));
    const models = spare ?? [];
    const looseCustoms = projects.isWhole ? Array.from(customs ?? []).filter(([hash]) => !uses.customs.has(hash)) : [];
    const loosePictures = projects.isWhole ? Array.from(pictures ?? []).filter(([id]) => !ids.has(id)) : [];

    return {
      projects: projects.tally,
      game: tally(files.filter(file => !taken.includes(file)).map(file => file.size)),
      models: tally(taken.map(file => file.size)),
      customs: tally(customs?.values() ?? []),
      pictures: tally(pictures?.values() ?? []),
      unused: {
        models: models.map(file => file.path),
        customs: looseCustoms.map(([hash]) => hash),
        pictures: loosePictures.map(([id]) => id),
        ties: projects.isWhole ? Array.from(ties?.keys() ?? []).filter(id => !ids.has(id)) : [],
        tally: tally([...models.map(file => file.size), ...looseCustoms.map(([, size]) => size), ...loosePictures.map(([, size]) => size)]),
      },
    };
  });

  return error === null ? [null, survey] : [toError(error), null];
}
