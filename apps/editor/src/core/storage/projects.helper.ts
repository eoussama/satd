import type { TNullable, TResult } from "@eoussama/core";

import type { IProject } from "../types/project.type.ts";
import type { IAsideProject, IKeptProject, IProjectRecord, IProjectSummary } from "../types/storage.type.ts";

import { isObject } from "@eoussama/core";
import { PROJECTS_STORE, RECORD_VERSION } from "../consts/storage.const.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { StorageError } from "../errors/storage.error.ts";
import { parseProject, serializeProject } from "../project/project.helper.ts";
import { transact } from "./database.helper.ts";



/**
 * @description
 * Read the record of a project from what the browser kept, which is not trusted: it has to be a record in the version
 * this build reads, with each of its fields of its type. Its project is still text here, and is checked when it is opened.
 *
 * @param value - What the browser kept
 * @returns The record, or null if what was kept is not one
 */
export function parseProjectRecord(value: unknown): TNullable<IProjectRecord> {
  if (!isObject(value) || value.version !== RECORD_VERSION) {
    return null;
  }

  const { id, name, count, isPrefab, isTemplate, updatedAt, project } = value;

  return typeof id === "string" && typeof name === "string" && typeof project === "string"
    && typeof count === "number" && Number.isFinite(count)
    && typeof updatedAt === "number" && Number.isFinite(updatedAt)
    ? { version: RECORD_VERSION, id, name, count, updatedAt, ...isPrefab === true ? { isPrefab } : null, ...isTemplate === true ? { isTemplate } : null, project }
    : null;
}

/**
 * @description
 * Read a project that was put aside from what the browser kept, which is not trusted: it has to hold the record of a project
 * and when the window that put it aside last knew the browser to keep it
 *
 * @param value - What the browser kept
 * @returns The project that was put aside, or null if what was kept is not one
 */
export function parseAsideProject(value: unknown): TNullable<IAsideProject> {
  if (!isObject(value) || typeof value.since !== "number" || !Number.isFinite(value.since)) {
    return null;
  }

  const record = parseProjectRecord(value.record);

  return record === null ? null : { record, since: value.since, ...typeof value.picture === "string" ? { picture: value.picture } : null };
}

/**
 * @description
 * Tell what the lists of projects show of a record
 *
 * @param record - The record of a project
 * @returns What the project is called, how many TextDraws it has and when it was last kept, under its id
 */
function toSummary(record: IProjectRecord): IProjectSummary {
  const { count, id, isPrefab, isTemplate, name, updatedAt } = record;

  return { id, name, count, updatedAt, ...isPrefab === true ? { isPrefab } : null, ...isTemplate === true ? { isTemplate } : null };
}

/**
 * @description
 * Make the record a project is kept as
 *
 * @param id - The id of the project
 * @param project - The project
 * @param time - When it is kept, in milliseconds since the first of January 1970
 * @returns The record, with the project as the JSON text the editor saves
 */
export function toProjectRecord(id: string, project: IProject, time: number): IProjectRecord {
  return {
    version: RECORD_VERSION,
    id,
    name: project.document.name,
    count: project.document.textdraws.length,
    updatedAt: time,
    ...project.editor.prefab === undefined ? null : { isPrefab: true as const },
    project: serializeProject(project),
  };
}

/**
 * @description
 * List the projects the browser keeps, the one kept last first. What it keeps that is not the record of a project is left out.
 *
 * @returns A promise that settles with what the lists show of each project, or with the error that says why they cannot be listed
 */
export async function listProjects(): Promise<TResult<StorageError, ReadonlyArray<IProjectSummary>>> {
  const [error, kept] = await transact(PROJECTS_STORE, "readonly", store => store.getAll());

  if (error !== null) {
    return [error, null];
  }

  const records = kept.map(parseProjectRecord).filter(record => record !== null);

  return [null, records.map(toSummary).toSorted((first, second) => second.updatedAt - first.updatedAt)];
}

/**
 * @description
 * Count what the browser keeps where the projects are, without reading any of it
 *
 * @returns A promise that settles with how many there are, or with the error
 */
export async function countProjects(): Promise<TResult<StorageError, number>> {
  return transact(PROJECTS_STORE, "readonly", store => store.count());
}

/**
 * @description
 * Check if the browser keeps something under the id of a project, whether this version of the editor can read it or not
 *
 * @param id - The id of the project
 * @returns A promise that settles with whether it does, or with the error
 */
export async function hasProject(id: string): Promise<TResult<StorageError, boolean>> {
  const [error, count] = await transact(PROJECTS_STORE, "readonly", store => store.count(id));

  return error === null ? [null, count > 0] : [error, null];
}

/**
 * @description
 * Read the record of a project as the browser keeps it, without opening the project in it.
 * It is what a project is brought back from after it was deleted.
 *
 * @param id - The id of the project
 * @returns A promise that settles with the record, with null if the browser keeps no project under the id, or with the error
 */
export async function readProjectRecord(id: string): Promise<TResult<StorageError, TNullable<IProjectRecord>>> {
  const [error, kept] = await transact<unknown>(PROJECTS_STORE, "readonly", store => store.get(id));

  return error === null ? [null, parseProjectRecord(kept)] : [error, null];
}

/**
 * @description
 * Read a project the browser keeps. What it keeps is read the way a file is: through the check of the project,
 * whose document the model reads. A record that does not pass is not opened, and is left where it is.
 *
 * @param id - The id of the project
 * @returns A promise that settles with the project and what the lists show of it as it is kept, with null if the browser keeps none under the id, or with the error that says why it cannot be read
 */
export async function readProject(id: string): Promise<TResult<StorageError, TNullable<IKeptProject>>> {
  const [error, record] = await readProjectRecord(id);

  if (error !== null) {
    return [error, null];
  }

  if (record === null) {
    return [null, null];
  }

  const [problem, project] = parseProject(record.project);

  return problem === null ? [null, { project, summary: toSummary(record) }] : [new StorageError(EStorageFailure.UNREADABLE, problem.message), null];
}

/**
 * @description
 * Keep a record in the browser, in place of the one of the same project. It is written whole or not at all:
 * when the writing fails, what the browser kept of the project is what it kept before.
 * A window that knows when the browser last kept the project says so, and the record is then not written over one
 * the browser kept later: another window changed the project since, and writing over it would lose what was done there.
 * The looking and the writing are one transaction, so nothing comes between them.
 *
 * @param record - The record of the project
 * @param since - When the browser last kept the project as far as this window knows, or null to write whatever it keeps
 * @returns A promise that settles with what the lists show of the project as it is kept now, or with the error that says why it is not
 */
export async function writeProjectRecord(record: IProjectRecord, since: TNullable<number> = null): Promise<TResult<StorageError, IProjectSummary>> {
  if (since === null) {
    const [error] = await transact(PROJECTS_STORE, "readwrite", store => store.put(record));

    return error === null ? [null, toSummary(record)] : [error, null];
  }

  let elsewhere = false;

  const [error] = await transact<unknown>(PROJECTS_STORE, "readwrite", (store) => {
    const kept: IDBRequest<unknown> = store.get(record.id);

    kept.addEventListener("success", () => {
      const existing = parseProjectRecord(kept.result);

      elsewhere = existing !== null && existing.updatedAt > since;

      if (!elsewhere) {
        store.put(record);
      }
    }, { once: true });

    return kept;
  });

  if (error !== null) {
    return [error, null];
  }

  return elsewhere ? [new StorageError(EStorageFailure.ELSEWHERE), null] : [null, toSummary(record)];
}

/**
 * @description
 * Keep a project in the browser, in place of what it kept of it
 *
 * @param id - The id of the project
 * @param project - The project as it is now
 * @param time - When it is kept, in milliseconds since the first of January 1970
 * @param since - When the browser last kept the project as far as this window knows, or null to write whatever it keeps
 * @returns A promise that settles with what the lists show of the project as it is kept now, or with the error that says why it is not
 */
export async function writeProject(id: string, project: IProject, time: number, since: TNullable<number> = null): Promise<TResult<StorageError, IProjectSummary>> {
  return writeProjectRecord(toProjectRecord(id, project, time), since);
}

/**
 * @description
 * Take a project out of the browser. Deleting one it does not keep is no failure.
 *
 * @param id - The id of the project
 * @returns A promise that settles once the project is gone, or with the error that says why it is not
 */
export async function deleteProject(id: string): Promise<TResult<StorageError, null>> {
  const [error] = await transact(PROJECTS_STORE, "readwrite", store => store.delete(id));

  return error === null ? [null, null] : [error, null];
}
