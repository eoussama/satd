import type { TSetupPage } from "../enums/setup-page.enum.ts";
import type { ISetupPage } from "../types/setup.type.ts";

import { t } from "@satd/language";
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
    name: t("common.editor"),
    title: t("setup.setUpSatd"),
    hint: t("setup.itIsFilledInAlreadyAndYou"),
    said: t("setup.setUpSatdStep1Of3"),
  },
  [ESetupPage.GAME]: {
    name: t("common.game"),
    title: t("setup.yourGamesScreen"),
    hint: t("setup.whatYouWriteForAndWhatYou"),
    said: t("setup.yourGamesScreenStep2Of3"),
  },
  [ESetupPage.ASSETS]: {
    name: t("setup.assets"),
    title: t("setup.yourGamesAssets"),
    hint: t("setup.satdDrawsAsTheGameDoesOnce"),
    said: t("setup.yourGamesAssetsStep3Of3"),
  },
};

/**
 * @description
 * What is said once the editor draws with the user's game
 */
export const GAME_TAKEN = t("setup.satdDrawsWithYourGameNow");

/**
 * @description
 * What a tile of the setup looks like that something is picked by: a picture with a frame, which is that of what is selected on the one that is on
 */
export const SETUP_TILE = "relative flex cursor-pointer flex-col overflow-hidden rounded-md border text-xs text-muted-foreground hover:border-muted-foreground focus-frame data-pressed:border-primary data-pressed:text-foreground data-pressed:ring-1 data-pressed:ring-primary";
