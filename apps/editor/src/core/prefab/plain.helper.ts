import type { IProjectSummary } from "../types/storage.type.ts";



/**
 * @description
 * Leave the prefabs and the templates out of the projects the browser keeps, for whatever lists projects. Both are kept as a project is, and listed by themselves.
 *
 * @param projects - What the lists show of each
 * @returns Those that are neither, in their order
 */
export function listPlain(projects: ReadonlyArray<IProjectSummary>): ReadonlyArray<IProjectSummary> {
  const isPlain = ({ isPrefab, isTemplate }: IProjectSummary): boolean => isPrefab !== true && isTemplate !== true;

  return projects.every(isPlain) ? projects : projects.filter(isPlain);
}
