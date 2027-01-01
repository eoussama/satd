import type { TConfirmation } from "../enums/confirmation.enum.ts";
import type { TSnapTarget } from "../enums/snap-target.enum.ts";

import { t } from "@satd/language";
import { EConfirmation } from "../enums/confirmation.enum.ts";
import { ESnapTarget } from "../enums/snap-target.enum.ts";



/*
 * What the settings that are on or off are called, apart from the options the menus of the editor offer: only the settings and the command menu ask for them.
 */

/**
 * @description
 * What a setting that is on or off is called, and what it does
 */
interface IFlagTitle {

  /**
   * @description
   * What the setting is called
   */
  readonly label: string;

  /**
   * @description
   * What the setting does, in a sentence
   */
  readonly hint: string;
}

/**
 * @description
 * What things can snap to, in the order the settings list them, each with what it is called and what it stands for
 */
export const SNAP_TARGET_TITLES: ReadonlyArray<readonly [target: TSnapTarget, title: IFlagTitle]> = [
  [ESnapTarget.GUIDES, { label: t("settingTitles.snapToTheGuides"), hint: t("settingTitles.theGuidesYouDragOutOfThe") }],
  [ESnapTarget.GRID, { label: t("settingTitles.snapToTheGrid"), hint: t("settingTitles.theLinesOfTheGridWhileIt") }],
  [ESnapTarget.SCREEN, { label: t("settingTitles.snapToTheScreen"), hint: t("settingTitles.theEdgesAndTheMiddleOfThe") }],
  [ESnapTarget.TEXTDRAWS, { label: t("settingTitles.snapToTextdraws"), hint: t("settingTitles.theSidesAndTheMiddlesOfThe") }],
];

/**
 * @description
 * What the editor can ask before doing, in the order the settings list them, each with what it is called and what it is about
 */
export const CONFIRMATION_TITLES: ReadonlyArray<readonly [confirmation: TConfirmation, title: IFlagTitle]> = [
  [EConfirmation.DELETE_PROJECT, { label: t("settingTitles.askBeforeDeletingAProject"), hint: t("settingTitles.aDeletedProjectCanBeBroughtBack") }],
  [EConfirmation.LEAVE_FILE, { label: t("settingTitles.askBeforeLeavingUnsavedChanges"), hint: t("settingTitles.whenAProjectHasChangesItsFile") }],
  [EConfirmation.RESET_SETTINGS, { label: t("settingTitles.askBeforeResetting"), hint: t("settingTitles.whenTheSettingsOrAllTheShortcuts") }],
];
