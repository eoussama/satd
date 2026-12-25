import type { TKeyAction } from "../enums/index.ts";



/**
 * @description
 * The name of the key a player has bound to each action, which is what a key token shows.
 * It depends on each player's controls, so whoever lays a TextDraw out gives the names to show.
 * An action that is given no name shows nothing.
 */
export type TKeyNames = Readonly<Partial<Record<TKeyAction, string>>>;
