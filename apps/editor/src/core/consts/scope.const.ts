import type { TScope } from "@satd/model";

import { EScope, MAX_GLOBAL_TEXTDRAWS, MAX_PLAYER_TEXTDRAWS } from "@satd/model";



/**
 * @description
 * What each scope is called in the editor
 */
export const SCOPE_TITLES: Readonly<Record<TScope, string>> = {
  [EScope.GLOBAL]: "Global",
  [EScope.PLAYER]: "Per-player",
};

/**
 * @description
 * How many TextDraws of each scope a server holds
 */
export const SCOPE_LIMITS: Readonly<Record<TScope, number>> = {
  [EScope.GLOBAL]: MAX_GLOBAL_TEXTDRAWS,
  [EScope.PLAYER]: MAX_PLAYER_TEXTDRAWS,
};
