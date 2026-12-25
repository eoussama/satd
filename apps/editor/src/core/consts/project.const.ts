import type { IProject } from "../types/project.type.ts";



/**
 * @description
 * The version of the format projects are written in.
 * It goes up when the format changes in a way an older editor cannot read.
 */
export const PROJECT_VERSION: IProject["version"] = 1;
