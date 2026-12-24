/**
 * @description
 * How many steps a history keeps unless it is created with another limit.
 * A step holds one reference to a state and copies nothing. The states of an immutable document
 * share whatever did not change between them, so a step costs what its change replaced, not a whole state.
 */
export const DEFAULT_HISTORY_LIMIT = 100;
