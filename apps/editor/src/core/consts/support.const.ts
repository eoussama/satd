import type { ITipRecord } from "../types/support.type.ts";



/**
 * @description
 * How long a day is, in milliseconds
 */
export const DAY = 24 * 60 * 60 * 1000;

/**
 * @description
 * On how many different days the editor has to have been used before anybody is reminded that a tip can be left
 */
export const TIP_DAYS = 5;

/**
 * @description
 * How often something has to have been taken out of the editor before that, as code or as a file: it was of use by then
 */
export const TIP_USES = 3;

/**
 * @description
 * How long after one reminder the next can come, in milliseconds
 */
export const TIP_PAUSE = 60 * DAY;

/**
 * @description
 * How long nobody is reminded who went to leave a tip, in milliseconds
 */
export const TIP_THANKS = 180 * DAY;

/**
 * @description
 * How many days after the last one that was counted the count still holds. After more than that the clock was set to another year,
 * or somebody is back who begins anew: both are counted from the start.
 */
export const TIP_MEMORY = 365;

/**
 * @description
 * How long the editor looks for a moment to show the reminder in once something was taken out of it, in milliseconds. After that it waits for the next time.
 */
export const TIP_PATIENCE = 2 * 60 * 1000;

/**
 * @description
 * How long nothing has to have been pressed before the reminder shows, in milliseconds
 */
export const TIP_REST = 3000;

/**
 * @description
 * How often the editor looks whether such a moment is there, in milliseconds
 */
export const TIP_LOOK = 500;

/**
 * @description
 * How long the reminder stays by itself, in milliseconds
 */
export const TIP_DURATION = 15_000;

/**
 * @description
 * What is known in a browser where nothing was counted yet
 */
export const NEW_TIP_RECORD: ITipRecord = { days: 0, day: null, uses: 0, shownAt: null, tippedAt: null, isOff: false };
