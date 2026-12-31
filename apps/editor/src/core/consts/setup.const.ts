import type { TSetupPage } from "../enums/setup-page.enum.ts";
import type { ISetupPage } from "../types/setup.type.ts";

import { ESetupPage } from "../enums/setup-page.enum.ts";



/**
 * @description
 * The steps of the setup, in the order they come in
 */
export const SETUP_ORDER: ReadonlyArray<TSetupPage> = [ESetupPage.EDITOR, ESetupPage.GAME, ESetupPage.ASSETS];

/**
 * @description
 * What each step of the setup says over what it asks
 */
export const SETUP_PAGES: Readonly<Record<TSetupPage, ISetupPage>> = {
  [ESetupPage.EDITOR]: {
    name: "Editor",
    title: "Set up SATD",
    hint: "It is filled in already, and you can change all of it later.",
    said: "Set up SATD, step 1 of 3",
  },
  [ESetupPage.GAME]: {
    name: "Game",
    title: "Your game's screen",
    hint: "What you write for, and what you see around your TextDraws.",
    said: "Your game's screen, step 2 of 3",
  },
  [ESetupPage.ASSETS]: {
    name: "Assets",
    title: "Your game's assets",
    hint: "SATD draws as the game does once it has them.",
    said: "Your game's assets, step 3 of 3",
  },
};

/**
 * @description
 * What is said once the editor draws with the user's game
 */
export const GAME_TAKEN = "SATD draws with your game now";

/**
 * @description
 * What a tile of the setup looks like that something is picked by: a picture with a frame, which is that of what is selected on the one that is on
 */
export const SETUP_TILE = "relative flex cursor-pointer flex-col overflow-hidden rounded-md border text-xs text-muted-foreground hover:border-muted-foreground focus-frame data-pressed:border-primary data-pressed:text-foreground data-pressed:ring-1 data-pressed:ring-primary";
