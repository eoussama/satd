import type { IProjectSummary } from "../types/storage.type.ts";



/**
 * @description
 * Leave the prefabs out of the projects the browser keeps, for whatever lists projects. A prefab is kept as a project is, and listed with the prefabs.
 *
 * @param projects - What the lists show of each
 * @returns Those that are no prefab, in their order
 */
export function listPlain(projects: ReadonlyArray<IProjectSummary>): ReadonlyArray<IProjectSummary> {
  return projects.some(project => project.isPrefab === true) ? projects.filter(project => project.isPrefab !== true) : projects;
}
