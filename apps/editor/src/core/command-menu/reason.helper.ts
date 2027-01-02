import type { TNullable } from "@eoussama/core";

import type { TCommand } from "../enums/command.enum.ts";
import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { MAX_GROUP_DEPTH } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGuideStore } from "../../state/guide.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { readAlignTarget } from "../commands/arrange.helper.ts";
import { PLACE_COMMANDS } from "../consts/tab.const.ts";
import { readUnlocked } from "../document/locked.helper.ts";
import { EAlignTarget } from "../enums/align-target.enum.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EOutlineReason } from "../enums/outline-reason.enum.ts";
import { hasLayers } from "../layers/search.helper.ts";
import { listHeldBy, readMeantPieces } from "../piece/own.helper.ts";
import { readPieces } from "../piece/read.helper.ts";
import { explainKept, listMeantChanges, readCopies } from "../prefab/copies.helper.ts";
import { isAtStart } from "../start/shown.helper.ts";
import { readPlace } from "../tabs/going.helper.ts";
import { isPinned } from "../tabs/pin.helper.ts";
import { readOutlineReason } from "../view/mode.helper.ts";



/**
 * @description
 * What is said of a command that cannot run now and whose reason is not known
 */
export const NOT_NOW = t("commandMenu.reason.notNow");

/**
 * @description
 * What is said where there is nothing for a command to act on
 */
const NOTHING_SELECTED = t("commandMenu.nothingIsSelected");

/**
 * @description
 * What is said of what is only done with what shows, while all that is selected is hidden
 */
const HIDDEN = t("commandMenu.whatIsSelectedIsHidden");

/**
 * @description
 * What is said of what is only done with a group, while none is selected
 */
const NO_GROUP = t("commandMenu.noGroupIsSelected");

/**
 * @description
 * What is said of what is only done with a copy of a prefab, while none is selected
 */
const NO_COPY = t("commandMenu.noCopyOfAPrefabIsSelected");

/**
 * @description
 * What is said of what is only done with TextDraws, while a guide is selected
 */
const GUIDE_SELECTED = t("commandMenu.aGuideIsSelectedAndNoTextdraw");

/**
 * @description
 * Why the stage cannot switch to the game view, by what it is missing
 */
const OUTLINE_REASONS: Readonly<Record<string, string>> = {
  [EOutlineReason.NO_GAME]: t("commandMenu.theGameViewNeedsYourGameFiles"),
  [EOutlineReason.NO_WEBGL]: t("common.thisBrowserGivesNoWebgl2"),
  [EOutlineReason.NOT_PAINTED]: t("common.theGraphicsCardPaintsNothingNow"),
};

/**
 * @description
 * What is said of mirroring where nothing that is selected can be
 */
const FLIP_REASON = t("commandMenu.onlySpritesModelPreviewsAndGroupsAre");

/**
 * @description
 * What is said of mirroring where all that is selected is ready-made
 */
const PIECE_REASON = t("commandMenu.thereIsNothingInItToMirror");

/**
 * @description
 * What is said of a command that needs a second project
 */
const ONE_PROJECT = t("commandMenu.onlyOneProjectIsOpen");

/**
 * @description
 * Tell why nothing that is selected is mirrored
 *
 * @returns The reason
 */
function explainFlip(): string {
  return readPieces().length > 0 ? PIECE_REASON : FLIP_REASON;
}

/**
 * @description
 * Tell that there is only one project, for what needs several
 *
 * @returns The reason, or null while there are several
 */
function explainTab(): TNullable<string> {
  return useTabsStore.getState().tabs.length > 1 ? null : ONE_PROJECT;
}

/**
 * @description
 * Tell why there are no tabs to close beside the one that is on
 *
 * @param isMeant - Tells of a tab whether it is meant, by where it stands and where the one that is on does
 * @param none - What is said where no tab stands there at all
 * @returns The reason
 */
function explainBeside(isMeant: (place: number, on: number) => boolean, none: string): string {
  const { tabs } = useTabsStore.getState();
  const on = readPlace();

  return explainTab() ?? (tabs.some((_, place) => place !== on && isMeant(place, on)) ? t("commandMenu.theyArePinned") : none);
}

/**
 * @description
 * Tell why the tab that is on goes no further
 *
 * @param step - 1 to the right, and -1 to the left
 * @returns The reason
 */
function explainMove(step: 1 | -1): string {
  const { tabs } = useTabsStore.getState();
  const isEnd = tabs[readPlace() + step] === undefined;

  if (!isEnd) {
    return step === 1 ? t("commandMenu.itIsTheLastOfThePinned") : t("commandMenu.onlyPinnedTabsStandBeforeIt");
  }

  return explainTab() ?? (step === 1 ? t("commandMenu.itIsTheLastTab") : t("commandMenu.itIsTheFirstTab"));
}

/**
 * @description
 * Tell why there is nowhere to go to at a place of the strip of tabs
 *
 * @param index - The place, counted from 0
 * @returns The reason
 */
function explainPlace(index: number): string {
  const { length } = useTabsStore.getState().tabs;

  return explainTab() ?? (index < length ? t("commandMenu.itIsOnAlready") : t("commandMenu.onlyLengthProjectsAreOpen", { length }));
}

/**
 * @description
 * Say that no TextDraw is selected, where that is so, and that a guide is where one is in their place
 *
 * @returns What is said, or null when a TextDraw is selected
 */
function explainNothing(): TNullable<string> {
  if (useDocumentStore.getState().selection.length > 0) {
    return null;
  }

  return useGuideStore.getState().selected === null ? NOTHING_SELECTED : GUIDE_SELECTED;
}

/**
 * @description
 * Tell what keeps a command from acting on what is selected, if anything of that kind does
 *
 * @returns The reason, or null when something is selected that is not locked
 */
function explainSelection(): TNullable<string> {
  return explainNothing() ?? explainLocked();
}

/**
 * @description
 * Say that all of what is selected is locked, where that is so
 *
 * @returns What is said, or null when some of it is not
 */
function explainLocked(): TNullable<string> {
  return readUnlocked().length === 0 ? t("commandMenu.whatIsSelectedIsLocked") : null;
}

/**
 * @description
 * Why each command cannot run, for those that need more than something to act on
 */
const REASONS: Readonly<Partial<Record<TCommand, () => string>>> = {
  [ECommand.COLLECT_PALETTE]: () => t("common.noColorsOfItsOwnYet"),
  [ECommand.TAKE_PALETTES]: () => useDocumentStore.getState().history.present.state.palettes.length === 0 ? t("commandMenu.theProjectUsesNoPalette") : t("commandMenu.itHasTheColorsOfThisBrowser"),
  [ECommand.UNDO]: () => t("commandMenu.thereIsNothingToUndo"),
  [ECommand.REDO]: () => t("commandMenu.thereIsNothingToRedo"),
  [ECommand.SHOW_HUD]: () => t("commandMenu.allOfItShowsAlready"),
  [ECommand.HIDE_HUD]: () => t("commandMenu.noneOfItShows"),
  [ECommand.SELECT_ALL]: () => t("commandMenu.everythingThatCanBeIsSelectedOr"),
  [ECommand.SELECT_NEXT]: () => t("commandMenu.thereIsNoTextdrawToSelect"),
  [ECommand.SELECT_PREVIOUS]: () => t("commandMenu.thereIsNoTextdrawToSelect"),
  [ECommand.TOGGLE_HIDDEN_GLOBAL]: () => t("commandMenu.thereIsNoGlobalTextdraw"),
  [ECommand.TOGGLE_HIDDEN_PLAYER]: () => t("commandMenu.thereIsNoPerPlayerTextdraw"),
  [ECommand.FIND_LAYER]: () => hasLayers() ? t("commandMenu.aDialogIsOpenOverTheLayers") : t("commandMenu.thereIsNoTextdrawToFind"),
  [ECommand.REPEAT_IN_GRID]: () => explainNothing() ?? HIDDEN,
  [ECommand.EDIT_CONTENT]: () => explainNothing() ?? explainEdit(),
  [ECommand.COLOR_WORDS]: () => t("commandMenu.noWordsOfATextAreSelected"),
  [ECommand.SAVE_AS_TEMPLATE]: () => t("start.aPrefabIsPutIntoProjects"),
  [ECommand.RENAME]: () => explainNothing() ?? t("commandMenu.aNameIsGivenToOneTextdraw"),
  [ECommand.GROUP]: () => explainNothing() ?? t("commandMenu.groupsGoMaxgroupdepthDeepAtMost", { maxGroupDepth: MAX_GROUP_DEPTH }),
  [ECommand.UNGROUP]: () => explainNothing() ?? NO_GROUP,
  [ECommand.MAKE_PREFAB]: () => explainNothing() ?? t("commandMenu.groupsGoMaxgroupdepthDeepAtMost", { maxGroupDepth: MAX_GROUP_DEPTH }),
  [ECommand.EDIT_PREFAB]: () => explainNothing() ?? (readCopies().length > 1 ? t("commandMenu.copiesOfSeveralPrefabsAreSelected") : NO_COPY),
  [ECommand.UPDATE_COPY]: () => explainNothing() ?? (readCopies().length > 0 ? t("commandMenu.itIsUpToDate") : NO_COPY),
  [ECommand.UPDATE_COPIES]: () => t("commandMenu.noCopyOfAPrefabIsBehind"),
  [ECommand.PUT_BACK]: () => explainNothing() ?? explainPutBack(),
  [ECommand.MAKE_UNIQUE]: () => explainNothing() ?? NO_COPY,
  [ECommand.SELECT_INSIDE]: () => explainNothing() ?? NO_GROUP,
  [ECommand.SELECT_AROUND]: () => explainNothing() ?? t("commandMenu.whatIsSelectedIsInNoGroup"),
  [ECommand.DISTRIBUTE_HORIZONTALLY]: () => explainSelection() ?? explainDistribute(),
  [ECommand.DISTRIBUTE_VERTICALLY]: () => explainSelection() ?? explainDistribute(),
  [ECommand.FLIP_HORIZONTALLY]: () => explainSelection() ?? explainFlip(),
  [ECommand.FLIP_VERTICALLY]: () => explainSelection() ?? explainFlip(),
  [ECommand.COPY_AS_PAWN]: () => t("commandMenu.thereIsNoTextdrawToWrite"),
  [ECommand.DOWNLOAD_AS_PAWN]: () => t("commandMenu.thereIsNoTextdrawToWrite"),
  [ECommand.COPY_LINK]: () => t("commandMenu.thereIsNoTextdrawToShare"),
  [ECommand.COPY_LOCKED_LINK]: () => t("commandMenu.thereIsNoTextdrawToShare"),
  [ECommand.TOGGLE_OUTLINE]: () => OUTLINE_REASONS[readOutlineReason() ?? ""] ?? NOT_NOW,
  [ECommand.REMOVE_GUIDES]: () => t("commandMenu.theProjectHasNoGuides"),
  [ECommand.ZOOM_IN]: () => t("commandMenu.itIsAsCloseAsItGoes"),
  [ECommand.ZOOM_OUT]: () => t("commandMenu.itIsAsFarAwayAsIt"),
  [ECommand.ZOOM_ACTUAL]: () => t("commandMenu.theZoomIsAt100"),
  [ECommand.ZOOM_FIT]: () => t("commandMenu.theWholeScreenIsInView"),
  [ECommand.SELECT_TOOL]: () => t("commandMenu.thePointerSelectsAlready"),
  [ECommand.CLOSE_PROJECT]: () => isPinned() ? t("common.itIsPinnedUnpinItFirst") : t("commandMenu.onlyANewProjectIsOpenWith"),
  [ECommand.CLOSE_OTHERS]: () => explainBeside(() => true, ONE_PROJECT),
  [ECommand.CLOSE_LEFT]: () => explainBeside((place, on) => place < on, t("commandMenu.itIsTheFirstTab")),
  [ECommand.CLOSE_RIGHT]: () => explainBeside((place, on) => place > on, t("commandMenu.itIsTheLastTab")),
  [ECommand.CLOSE_SAVED]: () => t("commandMenu.noneIsSavedThatIsNotPinned"),
  [ECommand.REOPEN_PROJECT]: () => t("commandMenu.noProjectWasClosed"),
  [ECommand.NEXT_PROJECT]: () => ONE_PROJECT,
  [ECommand.PREVIOUS_PROJECT]: () => ONE_PROJECT,
  [ECommand.MOVE_TAB_LEFT]: () => explainMove(-1),
  [ECommand.MOVE_TAB_RIGHT]: () => explainMove(1),
  [ECommand.LAST_PROJECT]: () => explainTab() ?? t("commandMenu.itIsOnAlready"),
  ...Object.fromEntries(PLACE_COMMANDS.map((id, index) => [id, () => explainPlace(index)])),
  [ECommand.INSTALL]: () => t("commandMenu.thisBrowserDoesNotOfferToOr"),
};

/**
 * @description
 * Tell why the content of what is selected cannot be changed: it is ready-made and has no text, or nothing of it can be changed, or it is more than one TextDraw
 *
 * @returns The reason
 */
function explainEdit(): string {
  return readPieces().length === 1 ? explainLocked() ?? t("commandMenu.itHasNoTextOfItsOwn") : t("commandMenu.oneTextdrawIsEditedAtATime");
}

/**
 * @description
 * Tell why nothing is put back on the copies that are meant
 *
 * @returns The reason
 */
function explainPutBack(): string {
  const { state } = useDocumentStore.getState().history.present;
  const changed = readCopies().filter(meant => listMeantChanges(state, meant).length > 0);

  const byHand = readMeantPieces().filter(meant => listHeldBy(state, meant).length > 0);

  if (changed.length === 0) {
    if (byHand.length > 0) {
      return t("commandMenu.whatWasChangedOnItIsLocked");
    }

    return readMeantPieces().length === 0 && readCopies().length === 0 ? NO_COPY : t("commandMenu.nothingWasChangedOnIt");
  }

  return changed.map(explainKept).find(problem => problem !== null) ?? t("commandMenu.whatWasChangedOnItIsLocked");
}

/**
 * @description
 * Say how many TextDraws or groups it takes to spread them
 *
 * @returns What it takes
 */
function explainDistribute(): string {
  return readAlignTarget() === EAlignTarget.SCREEN ? t("commandMenu.itTakesTwoThatShow") : t("commandMenu.itTakesThreeThatShow");
}

/**
 * @description
 * Tell why a command cannot run now, for whoever looks for it and finds it at rest
 *
 * @param command - The command, which is not available
 * @returns The reason, in a few words
 */
export function explainCommand(command: ICommand): string {
  const reason = REASONS[command.id];

  // Nothing else is said of what waits for a project to be begun.
  if (isAtStart() && command.whileStart !== true && command.whileAway !== true) {
    return t("start.beginAProjectFirst");
  }

  if (reason !== undefined) {
    return reason();
  }

  const isOfSelection = command.group === ECommandGroup.EDIT || command.group === ECommandGroup.ARRANGE || command.id === ECommand.ZOOM_SELECTION;

  return (isOfSelection ? explainSelection() ?? HIDDEN : null) ?? NOT_NOW;
}
