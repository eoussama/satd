/**
 * @description
 * How long after something was let go of the storage is cleaned, in milliseconds. Several things that are let go of
 * one after the other are cleaned up after once, and what is brought back at the last moment is there again by then.
 */
export const CLEANING_DELAY = 2000;

/**
 * @description
 * How long after the editor opened the storage is cleaned, in milliseconds, when the editor is done with opening
 */
export const CLEANING_START = 8000;
