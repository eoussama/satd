import type { IProjectSummary } from "../types/storage.type.ts";



/**
 * @description
 * List the templates of the user's own among the projects the browser keeps
 *
 * @param projects - What the lists show of each
 * @returns Those that are templates, by their names
 */
export function listTemplates(projects: ReadonlyArray<IProjectSummary>): ReadonlyArray<IProjectSummary> {
  return projects.filter(({ isTemplate }) => isTemplate === true).toSorted((first, second) => first.name.localeCompare(second.name));
}
