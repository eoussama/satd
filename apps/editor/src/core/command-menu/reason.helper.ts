import type { TNullable } from "@eoussama/core";

import type { TCommand } from "../enums/command.enum.ts";
import type { ICommand } from "../types/command.type.ts";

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
import { readPlace } from "../tabs/going.helper.ts";
import { isPinned } from "../tabs/pin.helper.ts";
import { readOutlineReason } from "../view/mode.helper.ts";



/**
 * @description
 * What is said of a command that cannot run now and whose reason is not known
 */
export const NOT_NOW = "Not now";

/**
 * @description
 * What is said where there is nothing for a command to act on
 */
const NOTHING_SELECTED = "Nothing is selected";

/**
 * @description
 * What is said of what is only done with what shows, while all that is selected is hidden
 */
const HIDDEN = "What is selected is hidden";

/**
 * @description
 * What is said of what is only done with a group, while none is selected
 */
const NO_GROUP = "No group is selected";

/**
 * @description
 * What is said of what is only done with a copy of a prefab, while none is selected
 */
const NO_COPY = "No copy of a prefab is selected";

/**
 * @description
 * What is said of what is only done with TextDraws, while a guide is selected
 */
const GUIDE_SELECTED = "A guide is selected, and no TextDraw";

/**
 * @description
 * Why the stage cannot switch to the game view, by what it is missing
 */
const OUTLINE_REASONS: Readonly<Record<string, string>> = {
  [EOutlineReason.NO_GAME]: "The game view needs your game files",
  [EOutlineReason.NO_WEBGL]: "This browser gives no WebGL2",
  [EOutlineReason.NOT_PAINTED]: "The graphics card paints nothing now",
};

/**
 * @description
 * What is said of mirroring where nothing that is selected can be
 */
const FLIP_REASON = "Only sprites, model previews and groups are mirrored";

/**
 * @description
 * What is said of mirroring where all that is selected is ready-made
 */
const PIECE_REASON = "There is nothing in it to mirror";

/**
 * @description
 * What is said of a command that needs a second project
 */
const ONE_PROJECT = "Only one project is open";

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

  return explainTab() ?? (tabs.some((_, place) => place !== on && isMeant(place, on)) ? "They are pinned" : none);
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
    return step === 1 ? "It is the last of the pinned tabs" : "Only pinned tabs stand before it";
  }

  return explainTab() ?? (step === 1 ? "It is the last tab" : "It is the first tab");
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

  return explainTab() ?? (index < length ? "It is on already" : `Only ${length} projects are open`);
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
  return readUnlocked().length === 0 ? "What is selected is locked" : null;
}

/**
 * @description
 * Why each command cannot run, for those that need more than something to act on
 */
const REASONS: Readonly<Partial<Record<TCommand, () => string>>> = {
  [ECommand.COLLECT_PALETTE]: () => "No colors of its own yet",
  [ECommand.TAKE_PALETTES]: () => useDocumentStore.getState().history.present.state.palettes.length === 0 ? "The project uses no palette" : "It has the colors of this browser",
  [ECommand.UNDO]: () => "There is nothing to undo",
  [ECommand.REDO]: () => "There is nothing to redo",
  [ECommand.SHOW_HUD]: () => "All of it shows already",
  [ECommand.HIDE_HUD]: () => "None of it shows",
  [ECommand.SELECT_ALL]: () => "Everything that can be is selected, or there is nothing",
  [ECommand.SELECT_NEXT]: () => "There is no TextDraw to select",
  [ECommand.SELECT_PREVIOUS]: () => "There is no TextDraw to select",
  [ECommand.TOGGLE_HIDDEN_GLOBAL]: () => "There is no global TextDraw",
  [ECommand.TOGGLE_HIDDEN_PLAYER]: () => "There is no per-player TextDraw",
  [ECommand.FIND_LAYER]: () => hasLayers() ? "A dialog is open over the layers" : "There is no TextDraw to find",
  [ECommand.REPEAT_IN_GRID]: () => explainNothing() ?? HIDDEN,
  [ECommand.EDIT_CONTENT]: () => explainNothing() ?? explainEdit(),
  [ECommand.COLOR_WORDS]: () => "No words of a text are selected",
  [ECommand.RENAME]: () => explainNothing() ?? "A name is given to one TextDraw or one group",
  [ECommand.GROUP]: () => explainNothing() ?? `Groups go ${MAX_GROUP_DEPTH} deep at most`,
  [ECommand.UNGROUP]: () => explainNothing() ?? NO_GROUP,
  [ECommand.MAKE_PREFAB]: () => explainNothing() ?? `Groups go ${MAX_GROUP_DEPTH} deep at most`,
  [ECommand.EDIT_PREFAB]: () => explainNothing() ?? (readCopies().length > 1 ? "Copies of several prefabs are selected" : NO_COPY),
  [ECommand.UPDATE_COPY]: () => explainNothing() ?? (readCopies().length > 0 ? "It is up to date" : NO_COPY),
  [ECommand.UPDATE_COPIES]: () => "No copy of a prefab is behind it",
  [ECommand.PUT_BACK]: () => explainNothing() ?? explainPutBack(),
  [ECommand.MAKE_UNIQUE]: () => explainNothing() ?? NO_COPY,
  [ECommand.SELECT_INSIDE]: () => explainNothing() ?? NO_GROUP,
  [ECommand.SELECT_AROUND]: () => explainNothing() ?? "What is selected is in no group",
  [ECommand.DISTRIBUTE_HORIZONTALLY]: () => explainSelection() ?? explainDistribute(),
  [ECommand.DISTRIBUTE_VERTICALLY]: () => explainSelection() ?? explainDistribute(),
  [ECommand.FLIP_HORIZONTALLY]: () => explainSelection() ?? explainFlip(),
  [ECommand.FLIP_VERTICALLY]: () => explainSelection() ?? explainFlip(),
  [ECommand.COPY_AS_PAWN]: () => "There is no TextDraw to write",
  [ECommand.DOWNLOAD_AS_PAWN]: () => "There is no TextDraw to write",
  [ECommand.TOGGLE_OUTLINE]: () => OUTLINE_REASONS[readOutlineReason() ?? ""] ?? NOT_NOW,
  [ECommand.REMOVE_GUIDES]: () => "The project has no guides",
  [ECommand.ZOOM_IN]: () => "It is as close as it goes",
  [ECommand.ZOOM_OUT]: () => "It is as far away as it goes",
  [ECommand.ZOOM_ACTUAL]: () => "The zoom is at 100%",
  [ECommand.ZOOM_FIT]: () => "The whole screen is in view",
  [ECommand.SELECT_TOOL]: () => "The pointer selects already",
  [ECommand.CLOSE_PROJECT]: () => isPinned() ? "It is pinned, unpin it first" : "Only a new project is open, with nothing in it",
  [ECommand.CLOSE_OTHERS]: () => explainBeside(() => true, ONE_PROJECT),
  [ECommand.CLOSE_LEFT]: () => explainBeside((place, on) => place < on, "It is the first tab"),
  [ECommand.CLOSE_RIGHT]: () => explainBeside((place, on) => place > on, "It is the last tab"),
  [ECommand.CLOSE_SAVED]: () => "None is saved that is not pinned",
  [ECommand.REOPEN_PROJECT]: () => "No project was closed",
  [ECommand.NEXT_PROJECT]: () => ONE_PROJECT,
  [ECommand.PREVIOUS_PROJECT]: () => ONE_PROJECT,
  [ECommand.MOVE_TAB_LEFT]: () => explainMove(-1),
  [ECommand.MOVE_TAB_RIGHT]: () => explainMove(1),
  [ECommand.LAST_PROJECT]: () => explainTab() ?? "It is on already",
  ...Object.fromEntries(PLACE_COMMANDS.map((id, index) => [id, () => explainPlace(index)])),
  [ECommand.INSTALL]: () => "This browser does not offer to, or it is installed",
};

/**
 * @description
 * Tell why the content of what is selected cannot be changed: it is ready-made and has no text, or nothing of it can be changed, or it is more than one TextDraw
 *
 * @returns The reason
 */
function explainEdit(): string {
  return readPieces().length === 1 ? explainLocked() ?? "It has no text of its own" : "One TextDraw is edited at a time, and no group";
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
      return "What was changed on it is locked";
    }

    return readMeantPieces().length === 0 && readCopies().length === 0 ? NO_COPY : "Nothing was changed on it";
  }

  return changed.map(explainKept).find(problem => problem !== null) ?? "What was changed on it is locked";
}

/**
 * @description
 * Say how many TextDraws or groups it takes to spread them
 *
 * @returns What it takes
 */
function explainDistribute(): string {
  return readAlignTarget() === EAlignTarget.SCREEN ? "It takes two that show" : "It takes three that show";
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

  if (reason !== undefined) {
    return reason();
  }

  const isOfSelection = command.group === ECommandGroup.EDIT || command.group === ECommandGroup.ARRANGE || command.id === ECommand.ZOOM_SELECTION;

  return (isOfSelection ? explainSelection() ?? HIDDEN : null) ?? NOT_NOW;
}
