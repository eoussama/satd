import type { IProjectSummary } from "../types/storage.type.ts";



/*
 * The browser keeps three kinds of things as projects are kept: projects, prefabs and templates. Whoever goes through what it keeps asks here for the kind that is meant.
 */

/**
 * @description
 * Leave the prefabs and the templates out of what the browser keeps, for whatever lists projects. Both are listed by themselves.
 *
 * @param projects - What the lists show of each
 * @returns Those that are neither, in their order
 */
export function listPlain(projects: ReadonlyArray<IProjectSummary>): ReadonlyArray<IProjectSummary> {
  const isPlain = ({ isPrefab, isTemplate }: IProjectSummary): boolean => isPrefab !== true && isTemplate !== true;

  return projects.every(isPlain) ? projects : projects.filter(isPlain);
}

/**
 * @description
 * List what a tab can show of what the browser keeps: the projects, and the prefabs, which are edited as one. A template is begun with, and never opened:
 * whoever edited it as a project would have it no more.
 *
 * @param projects - What the lists show of each
 * @returns Those that can be opened, in their order
 */
export function listOpenable(projects: ReadonlyArray<IProjectSummary>): ReadonlyArray<IProjectSummary> {
  return projects.filter(({ isTemplate }) => isTemplate !== true);
}

/**
 * @description
 * List the prefabs among what the browser keeps
 *
 * @param projects - What the lists show of each
 * @returns The prefabs, in their order
 */
export function listKeptPrefabs(projects: ReadonlyArray<IProjectSummary>): ReadonlyArray<IProjectSummary> {
  return projects.filter(({ isPrefab }) => isPrefab === true);
}

/**
 * @description
 * List the templates of the user's own among what the browser keeps
 *
 * @param projects - What the lists show of each
 * @returns The templates, by their names
 */
export function listTemplates(projects: ReadonlyArray<IProjectSummary>): ReadonlyArray<IProjectSummary> {
  return projects.filter(({ isTemplate }) => isTemplate === true).toSorted((first, second) => first.name.localeCompare(second.name));
}
