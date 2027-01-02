import type { TScope } from "@satd/model";

import type { IGamemodeNames } from "../types/index.ts";

import { EScope } from "@satd/model";



/**
 * @description
 * The names of the three functions of a scope: the one that creates, the one that shows and the one that hides
 */
export type TFunctionNames = readonly [create: string, show: string, hide: string];

/**
 * @description
 * What the names of the functions start with: what each does, and the scope it does it for
 */
export const FUNCTION_PREFIXES: Readonly<Record<TScope, TFunctionNames>> = {
  [EScope.GLOBAL]: ["CreateGlobal", "ShowGlobal", "HideGlobal"],
  [EScope.PLAYER]: ["CreatePlayer", "ShowPlayer", "HidePlayer"],
};

/**
 * @description
 * What the names of the functions a gamemode calls start with, and that of the variable they share
 */
export const GAMEMODE_PREFIXES: IGamemodeNames = { show: "Show", hide: "Hide", click: "Click", clickPlayer: "ClickPlayer", made: "Made" };

/**
 * @description
 * What the functions a gamemode calls name something of their own, which a TextDraw of that name would be hidden behind: what was clicked
 */
export const GAMEMODE_LOCALS: ReadonlyArray<string> = ["clickedid", "playertextid"];
