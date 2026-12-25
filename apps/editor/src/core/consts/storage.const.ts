import type { IProjectRecord } from "../types/storage.type.ts";



/**
 * @description
 * What the database the editor keeps its projects in is called in the browser
 */
export const DATABASE_NAME = "satd";

/**
 * @description
 * The version of the database, which goes up when its stores change
 */
export const DATABASE_VERSION = 1;

/**
 * @description
 * The store of the database that holds the projects, each a record under its id
 */
export const PROJECTS_STORE = "projects";

/**
 * @description
 * The field of a record of a project that is its key in the store
 */
export const PROJECTS_KEY = "id";

/**
 * @description
 * The version of the format the record of a project is kept in.
 * It goes up when the format changes in a way an older build cannot read.
 */
export const RECORD_VERSION: IProjectRecord["version"] = 1;

/**
 * @description
 * How long the browser is given to open the database, in milliseconds. One that has not answered by then is taken
 * for one that keeps nothing, so that the editor opens all the same.
 */
export const DATABASE_TIMEOUT = 4000;

/**
 * @description
 * The key the id of the project that is open is kept under in the browser's local storage, for the editor to open with
 */
export const PROJECT_STORAGE_KEY = "satd.project";

/**
 * @description
 * The key the project is put under in the browser's local storage as the window is left with changes the database
 * does not have yet. The database answers later, which a window that is closing may not be there for,
 * and the local storage keeps what it is given at once. What is put here is moved to the database when the editor next opens.
 */
export const PENDING_STORAGE_KEY = "satd.pending";
