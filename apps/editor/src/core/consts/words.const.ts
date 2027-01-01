import type { TWordColor } from "../enums/word-color.enum.ts";

import { t } from "@satd/language";
import { ETextColor } from "@satd/layout";
import { EWordColor } from "../enums/word-color.enum.ts";



/*
 * What the row of dots is made of and says. Each is a whole sentence by itself, however alike they are: no language builds one out of the same pieces as another.
 */

/**
 * @description
 * The dots, in the order they stand in: the color of the text, and those of the game
 */
export const WORD_DOTS: ReadonlyArray<TWordColor> = [EWordColor.OWN, ...Object.values(ETextColor)];

/**
 * @description
 * What the row is called
 */
export const WORD_DOTS_TITLE = t("words.colorOfTheSelectedWords");

/**
 * @description
 * What each dot is called
 */
export const WORD_COLOR_TITLES: Readonly<Record<TWordColor, string>> = {
  [EWordColor.OWN]: t("words.theTextsOwnColor"),
  [EWordColor.RED]: t("words.red"),
  [EWordColor.GREEN]: t("words.green"),
  [EWordColor.BLUE]: t("words.blue"),
  [EWordColor.YELLOW]: t("words.yellow"),
  [EWordColor.PURPLE]: t("words.purple"),
  [EWordColor.WHITE]: t("common.white"),
  [EWordColor.BLACK]: t("common.black"),
};

/**
 * @description
 * What a dot is called while the words have its color and another press makes that lighter. Black stays black.
 */
export const LIGHTER_TITLES: Readonly<Record<TWordColor, string>> = {
  ...WORD_COLOR_TITLES,
  [EWordColor.RED]: t("words.redLighterWithEachClick"),
  [EWordColor.GREEN]: t("words.greenLighterWithEachClick"),
  [EWordColor.BLUE]: t("words.blueLighterWithEachClick"),
  [EWordColor.YELLOW]: t("words.yellowLighterWithEachClick"),
  [EWordColor.PURPLE]: t("words.purpleLighterWithEachClick"),
  [EWordColor.WHITE]: t("words.whiteLighterWithEachClick"),
};

/**
 * @description
 * What the dot of the text's own color is called where the words cannot have that
 */
export const NO_OWN_TITLE = t("words.theTextsOwnColorWhichTheGame");

/**
 * @description
 * What is said once the words have a color: first as it is, then where it was made lighter
 */
export const GIVEN_WORDS: Readonly<Record<TWordColor, readonly [plain: string, lighter: string]>> = {
  [EWordColor.OWN]: [t("words.theWordsHaveTheTextsOwnColor"), t("words.theWordsHaveTheTextsOwnColor")],
  [EWordColor.RED]: [t("words.theWordsAreRed"), t("words.theWordsAreALighterRed")],
  [EWordColor.GREEN]: [t("words.theWordsAreGreen"), t("words.theWordsAreALighterGreen")],
  [EWordColor.BLUE]: [t("words.theWordsAreBlue"), t("words.theWordsAreALighterBlue")],
  [EWordColor.YELLOW]: [t("words.theWordsAreYellow"), t("words.theWordsAreALighterYellow")],
  [EWordColor.PURPLE]: [t("words.theWordsArePurple"), t("words.theWordsAreALighterPurple")],
  [EWordColor.WHITE]: [t("words.theWordsAreWhite"), t("words.theWordsArePureWhite")],
  [EWordColor.BLACK]: [t("words.theWordsAreBlack"), t("words.theWordsAreBlack")],
};

/**
 * @description
 * What is said of what comes after the words where it cannot have its color back, by the color it turns to: first as that is, then where it is a lighter one
 */
export const REST_NOTES: Readonly<Record<Exclude<TWordColor, "own">, readonly [plain: string, lighter: string]>> = {
  [EWordColor.RED]: [t("words.theRestTurnsRedTheGameHas"), t("words.theRestTurnsLightRedTheGame")],
  [EWordColor.GREEN]: [t("words.theRestTurnsGreenTheGameHas"), t("words.theRestTurnsLightGreenTheGame")],
  [EWordColor.BLUE]: [t("words.theRestTurnsBlueTheGameHas"), t("words.theRestTurnsLightBlueTheGame")],
  [EWordColor.YELLOW]: [t("words.theRestTurnsYellowTheGameHas"), t("words.theRestTurnsLightYellowTheGame")],
  [EWordColor.PURPLE]: [t("words.theRestTurnsPurpleTheGameHas"), t("words.theRestTurnsLightPurpleTheGame")],
  [EWordColor.WHITE]: [t("words.theRestTurnsWhiteTheGameHas"), t("words.theRestTurnsPureWhiteTheGame")],
  [EWordColor.BLACK]: [t("words.theRestTurnsBlackTheGameHas"), t("words.theRestTurnsBlackTheGameHas")],
};

/**
 * @description
 * What is said where a letter outside of the words can lose its shade with a dot, for the line it is on
 */
export const STRAY_NOTE = t("words.aWordThatStartsALineCan");

/**
 * @description
 * How far the row of dots on the canvas stands from the words, in CSS pixels. The marks of codes hang between the two.
 */
export const DOTS_GAP = 10;

/**
 * @description
 * How far it stays from the edge of what is seen of the stage, in CSS pixels
 */
export const DOTS_MARGIN = 6;
