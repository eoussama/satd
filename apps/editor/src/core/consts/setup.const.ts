import type { TSetupPage } from "../enums/setup-page.enum.ts";
import type { ISetupPage } from "../types/setup.type.ts";

import { ESetupPage } from "../enums/setup-page.enum.ts";



/**
 * @description
 * What each page of the setup says over and beside what it asks
 */
export const SETUP_PAGES: Readonly<Record<TSetupPage, ISetupPage>> = {
  [ESetupPage.CHOICES]: {
    title: "Set up SATD",
    hint: "It is filled in already, and you can change all of it later.",
    place: "1 of 2",
    spokenPlace: "Step 1 of 2",
    said: "Set up SATD, step 1 of 2",
  },
  [ESetupPage.GAME]: {
    title: "Your game's files",
    hint: "SATD draws as the game does once it has them.",
    place: "2 of 2",
    spokenPlace: "Step 2 of 2",
    said: "Your game's files, step 2 of 2",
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
