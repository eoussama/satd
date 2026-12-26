/**
 * @description
 * What stands before the id of a project in the name of the lock the window that edits the project holds
 */
export const PROJECT_LOCK_PREFIX = "satd.project.";

/**
 * @description
 * What the channel the windows of the editor tell each other things through is called
 */
export const WINDOW_CHANNEL = "satd";

/**
 * @description
 * How long a window that opens waits for the lock of its project, in milliseconds. A window that is reloaded gives its lock back
 * as it goes, and the browser may take a moment to notice.
 */
export const HOLD_WAIT = 500;

/**
 * @description
 * How long a window that takes a project over waits for the one that has it to keep what it has yet to keep, in milliseconds.
 * One that has not answered by then is asleep or stuck, and is not waited for: what it had was kept as it was hidden.
 */
export const HANDOVER_WAIT = 1500;

/**
 * @description
 * The name of the lock every window of the editor holds beside the others for as long as it is open, by which they are counted
 */
export const WINDOW_LOCK = "satd.window";

/**
 * @description
 * The name of the lock the storage is cleaned under. A window that opens waits for a cleaning that is under way.
 */
export const CLEANING_LOCK = "satd.cleaning";

/**
 * @description
 * How long a window that opens waits for a cleaning at the most, in milliseconds. A large storage takes a while to look through,
 * and a window that is stuck never gets done with it: neither may keep the editor from showing.
 */
export const CLEANING_WAIT = 1000;
