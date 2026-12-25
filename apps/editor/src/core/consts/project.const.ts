import type { IProject } from "../types/project.type.ts";



/**
 * @description
 * The version of the format projects are written in.
 * It goes up when the format changes in a way an older editor cannot read.
 */
export const PROJECT_VERSION: IProject["version"] = 1;

/**
 * @description
 * How long after a change the project is kept in the browser, in milliseconds. Changes made meanwhile are kept with it,
 * so a drag or a word typed costs one writing and none of it waits longer than this.
 */
export const AUTOSAVE_DELAY = 300;

/**
 * @description
 * What a copy of a project is called after the project it is a copy of
 */
export const COPY_SUFFIX = " copy";
