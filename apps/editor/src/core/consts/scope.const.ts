import type { TScope } from "@satd/model";

import { t } from "@satd/language";
import { EScope, MAX_GLOBAL_TEXTDRAWS, MAX_PLAYER_TEXTDRAWS } from "@satd/model";



/**
 * @description
 * What each scope is called in the editor
 */
export const SCOPE_TITLES: Readonly<Record<TScope, string>> = {
  [EScope.GLOBAL]: t("scope.global"),
  [EScope.PLAYER]: t("scope.perPlayer"),
};

/**
 * @description
 * What the step is called that has TextDraws shown to everyone or to one player each
 */
export const SCOPE_ACTIONS: Readonly<Record<TScope, string>> = {
  [EScope.GLOBAL]: t("scope.makeGlobal"),
  [EScope.PLAYER]: t("scope.makePerPlayer"),
};

/**
 * @description
 * How many TextDraws of each scope a server holds
 */
export const SCOPE_LIMITS: Readonly<Record<TScope, number>> = {
  [EScope.GLOBAL]: MAX_GLOBAL_TEXTDRAWS,
  [EScope.PLAYER]: MAX_PLAYER_TEXTDRAWS,
};
