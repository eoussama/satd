/**
 * @description
 * How many steps a history keeps unless it is created with another limit.
 * A step is one reference to a state, never a copy of it. The states are immutable and share whatever
 * did not change between them, so what a step costs is what its change replaced, not a whole state.
 */
export const DEFAULT_HISTORY_LIMIT = 100;
