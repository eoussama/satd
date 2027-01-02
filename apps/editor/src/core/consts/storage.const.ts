import type { IProjectRecord } from "../types/storage.type.ts";



/**
 * @description
 * What the database the editor keeps its projects in is called in the browser.
 * It keeps what was read of the user's game there too, and the picture a project is laid over.
 */
export const DATABASE_NAME = "satd";

/**
 * @description
 * The version of the database, which goes up when its stores change.
 * Version 1 had the store of the projects alone. Version 2 added the store of the game and the store of the pictures,
 * version 3 the store of the files of custom models, and version 4 the store of what ties projects to their files.
 */
export const DATABASE_VERSION = 4;

/**
 * @description
 * The store of the database that holds the projects, each a record under its id
 */
export const PROJECTS_STORE = "projects";

/**
 * @description
 * The field of a record of a project that is its key in the store
 */
const PROJECTS_KEY = "id";

/**
 * @description
 * The store of the database that holds what was read of the user's game: its files as they were given,
 * each under its place in the game's folder, and beside them what tells of them all.
 * It is a cache: a browser may empty it, and the editor then asks for the files again.
 */
export const GAME_STORE = "game";

/**
 * @description
 * The store of the database that holds the picture a project is laid over, under the id of the project
 */
export const PICTURES_STORE = "pictures";

/**
 * @description
 * The store of the database that holds the files of custom models, each under the hash of its bytes. The projects name them
 * by those, so a copy of a project has the files of the one it was made from, and a project that is opened from a file
 * finds the ones another project of this browser has.
 */
export const CUSTOMS_STORE = "customs";

/**
 * @description
 * The store of the database that holds what ties a project to the file it was opened from or saved to, under the id of the project
 */
export const TIES_STORE = "ties";

/**
 * @description
 * The stores of the database, each with the field of a record that is its key in the store,
 * or null for a store whose records are given their key as they are written
 */
export const DATABASE_STORES: ReadonlyArray<readonly [store: string, key: string | null]> = [
  [PROJECTS_STORE, PROJECTS_KEY],
  [GAME_STORE, null],
  [PICTURES_STORE, null],
  [CUSTOMS_STORE, null],
  [TIES_STORE, null],
];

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
 * The key the id of the project that is open is kept under, for the editor to open with: for each window by itself, which a reload
 * brings back to its own project, and for the browser as a whole, which a new window opens with
 */
export const PROJECT_STORAGE_KEY = "satd.project";

/**
 * @description
 * The key the tabs of a window are kept under, for the editor to open with them again: for each window by itself, and for the browser as a whole,
 * as the project that is open is. Which of them is on is what that says.
 */
export const TABS_STORAGE_KEY = "satd.tabs";

/**
 * @description
 * The key it is kept under in a window that it is to open with an empty project the next time it loads, beside those that were open
 */
export const EMPTY_STORAGE_KEY = "satd.empty";

/**
 * @description
 * What the keys start with that projects are put under in the browser's local storage as their windows are left with changes the database
 * does not have yet. The database answers later, which a window that is closing may not be there for,
 * and the local storage keeps what it is given at once. What is put here is moved to the database when the editor next opens.
 * An editor from before windows knew of each other put the one project it had under this very key.
 */
export const PENDING_STORAGE_KEY = "satd.pending";

/**
 * @description
 * What the key of a project that is put aside starts with, before the id of the project.
 * Each project has a key of its own, since a browser that is closed leaves several windows at once.
 */
export const PENDING_STORAGE_PREFIX = `${PENDING_STORAGE_KEY}.`;

/**
 * @description
 * The key it is kept under in a window that the editor asks there how it is to start, from when it was found to be used for the first time
 * until that is answered, so that a reload in the middle asks again
 */
export const SETUP_STORAGE_KEY = "satd.setup";

/**
 * @description
 * The key it is kept under in the window's session storage that the settings are to open again, which they were as the editor was reloaded to speak another language
 */
export const REOPEN_STORAGE_KEY = "satd.reopen";

/**
 * @description
 * The key the notices the user sent away are kept under in the browser's local storage, so that each is shown once
 */
export const NOTICES_STORAGE_KEY = "satd.notices";

/**
 * @description
 * The key the palettes of the browser are kept under in its local storage, which every window reads at once and is told of by the browser
 */
export const PALETTES_STORAGE_KEY = "satd.palettes";

/**
 * @description
 * The version of the format the palettes are kept in. It goes up when the format changes in a way an older build cannot read.
 */
export const PALETTES_VERSION = 1;

/**
 * @description
 * The key it is kept under whether the help is open and on what, and how far somebody is in its tutorials
 */
export const HELP_STORAGE_KEY = "satd.help";

/**
 * @description
 * The key it is kept under how much the editor was used, and what was answered to the reminder that a tip can be left.
 * It is no setting, so resetting those leaves it as it is.
 */
export const TIP_STORAGE_KEY = "satd.tip";

/**
 * @description
 * The version of the format that is kept in. It goes up when the format changes in a way an older build cannot read.
 */
export const TIP_VERSION = 1;

/**
 * @description
 * The key a window keeps under which link it opened last, by its hash, for as long as the window is there
 */
export const LINK_STORAGE_KEY = "satd.link";

/**
 * @description
 * The key it is kept under when the browser was last asked to keep the storage for good
 */
export const PERSISTENCE_STORAGE_KEY = "satd.persistence";

/**
 * @description
 * How long a browser that did not agree to keep the storage for good is not asked again, in milliseconds
 */
export const PERSISTENCE_PAUSE = 7 * 24 * 60 * 60 * 1000;
