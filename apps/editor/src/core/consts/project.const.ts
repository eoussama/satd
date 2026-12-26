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
 * It is also how long the camera has to rest before where the project is looked at from is kept.
 */
export const AUTOSAVE_DELAY = 300;

/**
 * @description
 * What a copy of a project is called after the project it is a copy of
 */
export const COPY_SUFFIX = " copy";

/**
 * @description
 * What a project is called after the one it was a version of, when it holds changes that were made in a window as another
 * window went on with the project
 */
export const RECOVERED_SUFFIX = " (recovered)";

/**
 * @description
 * How far from the origin of the world a camera read from a project can be, along either axis, in pixels of the target screen:
 * over a hundred screens of the widest kind. A project that says a camera farther than that says no camera at all:
 * out there the rulers count in numbers too large to tell one tick from the next, and never finish.
 */
export const CAMERA_REACH = 1_000_000;

/**
 * @description
 * How long keeping the project waits at most for its text to be brought to the document a slice at a time, in milliseconds.
 * A drag that goes on for longer than this does not keep the project from being kept: what is left is written at once then.
 */
export const TEXT_WAIT = 10_000;
