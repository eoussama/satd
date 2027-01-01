import type { TSheetAtWord, TSheetProperty } from "@satd/dsl";

import type { ISheetHint } from "../types/sheet.type.ts";

import { ESheetAtWord, ESheetProperty } from "@satd/dsl";
import { t } from "@satd/language";



/**
 * @description
 * What each property of the text means and what it takes, each in a line. What the text size means depends on the TextDraw,
 * which describeProperty of core/sheet/hint.helper.ts knows.
 */
export const SHEET_HINTS: Readonly<Record<TSheetProperty, ISheetHint>> = {
  [ESheetProperty.ID]: { takes: "\"text\"", means: t("sheetHint.whatTellsItFromTheOthersIn") },
  [ESheetProperty.SCOPE]: { takes: t("sheetHint.globalOrPlayer"), means: t("sheetHint.whoItIsMadeForTheServer") },
  [ESheetProperty.TEXT]: { takes: "\"text\"", means: t("sheetHint.whatItSaysWithTheGamesTokens") },
  [ESheetProperty.POSITION]: { takes: "x y", means: t("sheetHint.whereItIsAnchoredOnThe640") },
  [ESheetProperty.LETTER_SIZE]: { takes: "x y", means: t("sheetHint.howMuchItsLettersAreScaledAcross") },
  [ESheetProperty.TEXT_SIZE]: { takes: "x y", means: t("sheetHint.whereLinesWrapAndTheBoxEnds") },
  [ESheetProperty.ALIGNMENT]: { takes: t("sheetHint.leftCenterOrRight"), means: t("sheetHint.theSideItsLinesAreAlignedTo") },
  [ESheetProperty.COLOR]: { takes: t("sheetHint.aColorOrAName"), means: t("sheetHint.theColorOfItsLettersOrThe") },
  [ESheetProperty.USE_BOX]: { takes: t("sheetHint.trueOrFalse"), means: t("sheetHint.whetherABoxIsDrawnBehindIt") },
  [ESheetProperty.BOX_COLOR]: { takes: t("sheetHint.aColorOrAName"), means: t("sheetHint.theColorOfTheBox") },
  [ESheetProperty.SHADOW]: { takes: t("sheetHint.aNumber"), means: t("sheetHint.howFarTheShadowOfItsLetters") },
  [ESheetProperty.OUTLINE]: { takes: t("sheetHint.aNumber"), means: t("sheetHint.howThickTheOutlineOfItsLetters") },
  [ESheetProperty.BACKGROUND_COLOR]: { takes: t("sheetHint.aColorOrAName"), means: t("sheetHint.theColorOfTheShadowAndOf") },
  [ESheetProperty.FONT]: { takes: t("sheetHint.0To5"), means: t("sheetHint.0To3DrawText4Makes") },
  [ESheetProperty.PROPORTIONAL]: { takes: t("sheetHint.trueOrFalse"), means: t("sheetHint.whetherEachLetterIsAsWideAs") },
  [ESheetProperty.SELECTABLE]: { takes: t("sheetHint.trueOrFalse"), means: t("sheetHint.whetherAPlayerCanClickIt") },
  [ESheetProperty.PREVIEW_MODEL]: { takes: t("sheetHint.aModelNumber"), means: t("sheetHint.theModelAPreviewShowsSuchAs") },
  [ESheetProperty.PREVIEW_ROTATION]: { takes: "x y z", means: t("sheetHint.howTheModelIsTurnedInDegrees") },
  [ESheetProperty.PREVIEW_ZOOM]: { takes: t("sheetHint.aNumber"), means: t("sheetHint.howFarTheModelIsFromThe") },
  [ESheetProperty.PREVIEW_VEHICLE_COLORS]: { takes: t("sheetHint.twoColorNumbers"), means: t("sheetHint.theTwoColorsOfAVehicleBy") },
  [ESheetProperty.ORIGIN]: { takes: "x y", means: t("sheetHint.whereThe00OfTheGroup") },
  [ESheetProperty.PART]: { takes: "\"text\"", means: t("sheetHint.whichPartOfThePrefabItIs") },
  [ESheetProperty.OWN]: { takes: t("sheetHint.namesOfProperties"), means: t("sheetHint.whatOfItWasChangedHereAnd") },
  [ESheetProperty.PREFAB]: { takes: "\"name\" \"id\"", means: t("sheetHint.thePrefabThisGroupIsACopy") },
  [ESheetProperty.PREFAB_VERSION]: { takes: t("sheetHint.aNumber"), means: t("sheetHint.theVersionOfThePrefabTheCopy") },
  [ESheetProperty.PREFAB_PLACE]: { takes: "x y", means: t("sheetHint.whereTheCornerOfThePrefabIs") },
  [ESheetProperty.PREFAB_SCALE]: { takes: "x y", means: t("sheetHint.howManyTimesAsLargeAsThe") },
  [ESheetProperty.PREFAB_WITHOUT]: { takes: "\"parts\"", means: t("sheetHint.thePartsOfThePrefabThatWere") },
  [ESheetProperty.PREFAB_ARRANGED]: { takes: t("sheetHint.trueOrFalse"), means: t("sheetHint.whetherWhatIsInTheCopyWas") },
  [ESheetProperty.PREFAB_SETTINGS]: { takes: t("sheetHint.settingValueAndSoOn"), means: t("sheetHint.whatThisCopyHasOfItsOwn") },
  [ESheetProperty.PIECE]: { takes: t("sheetHint.aKindAndAVersion"), means: t("sheetHint.whatItIsOfWhatComesReady") },
  [ESheetProperty.PIECE_PLACE]: { takes: t("sheetHint.xYWidthHeight"), means: t("sheetHint.whereItsFrameStartsAndHowLarge") },
  [ESheetProperty.PIECE_SCREEN]: { takes: t("sheetHint.widthHeight"), means: t("sheetHint.theScreenItIsMadeForIn") },
  [ESheetProperty.PIECE_SETTINGS]: { takes: t("sheetHint.settingValueAndSoOn"), means: t("sheetHint.whatItIsSetToItsColors") },
  [ESheetProperty.PIECE_WITHOUT]: { takes: "\"parts\"", means: t("sheetHint.thePartsThatWereTakenOutOf") },
  [ESheetProperty.PIECE_ARRANGED]: { takes: t("sheetHint.trueOrFalse"), means: t("sheetHint.whetherWhatIsInItWasPut") },
};

/**
 * @description
 * What each word that starts with an at sign does, in a line
 */
export const SHEET_WORD_HINTS: Readonly<Record<TSheetAtWord, ISheetHint>> = {
  [ESheetAtWord.GROUP]: { takes: t("sheetHint.aNameIfAnyAndABlock"), means: t("sheetHint.holdsTextdrawsTogetherTheyArePlacedFrom") },
  [ESheetAtWord.NAME]: { takes: "\"text\"", means: t("sheetHint.whatTheDocumentIsCalled") },
  [ESheetAtWord.PALETTE]: { takes: t("sheetHint.aNameAndABlock"), means: t("sheetHint.holdsColorsUnderTheirNamesALine") },
  [ESheetAtWord.SETTINGS]: { takes: t("sheetHint.aBlock"), means: t("sheetHint.whatEachCopyOfThisPrefabCan") },
};
