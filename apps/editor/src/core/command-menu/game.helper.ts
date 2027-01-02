import type { TNullable } from "@eoussama/core";

import type { TGameReading } from "../enums/game-reading.enum.ts";
import type { IMenuItem } from "../types/menu.type.ts";

import { t } from "@satd/language";
import { useAppStore } from "../../state/app.state.ts";
import { useCustomStore } from "../../state/custom.state.ts";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { letModelsGo, letUnusedGo } from "../cleaning/sweep.helper.ts";
import { removeCustom } from "../custom/custom.helper.ts";
import { getCustomName } from "../custom/entry.helper.ts";
import { EArchiveReach } from "../enums/archive-reach.enum.ts";
import { EGameReading } from "../enums/game-reading.enum.ts";
import { EMenuGroup } from "../enums/menu-group.enum.ts";
import { EMenuMark } from "../enums/menu-mark.enum.ts";
import { EPersistence } from "../enums/persistence.enum.ts";
import { ESettingsSection } from "../enums/settings-section.enum.ts";
import { pickFiles } from "../file/file.helper.ts";
import { bringFolderBack, forgetGame, pickGameFolder, readGameAgain, takeGameInput } from "../game/game.helper.ts";
import { hasDirectoryPicker, hasFolderInput } from "../game/listing.helper.ts";
import { explainStart } from "../start/shown.helper.ts";
import { askPersistence } from "../storage/persistence.helper.ts";
import { notify } from "../toast/toast.helper.ts";



/**
 * @description
 * What everything about the user's own game has in the menu
 */
const GAME = { group: EMenuGroup.GAME, place: t("commandMenu.settingsGameFiles") } as const;

/**
 * @description
 * What everything about the custom models of the project has in the menu
 */
const CUSTOMS = { group: EMenuGroup.GAME, place: t("common.customModels") } as const;

/**
 * @description
 * What the files of a game that are picked one by one are, for the file input that asks for them
 */
const GAME_ACCEPT = ".txd,.dat";

/**
 * @description
 * Ask the user for files of the game through a file input, and read them
 *
 * @param isFolder - Whether a whole folder is asked for
 * @returns A promise that settles once they are read, or the user gave up
 */
async function askForGame(isFolder: boolean): Promise<void> {
  const files = await pickFiles(isFolder ? "" : GAME_ACCEPT, true, isFolder);

  if (files.length > 0) {
    await takeGameInput(files, EGameReading.REPLACE);
  }
}

/**
 * @description
 * Show the settings on the game's files, and have them ask for a folder
 *
 * @param reading - What the folder is asked for
 */
function askInSettings(reading: TGameReading): void {
  useDialogStore.getState().openSettings(ESettingsSection.GAME);
  useGameStore.getState().ask(reading);
}

/**
 * @description
 * Ask the browser to keep what the editor stores for good, and say what it answered
 *
 * @returns A promise that settles once it answered
 */
async function keepForGood(): Promise<void> {
  notify(await askPersistence()
    ? t("commandMenu.thisBrowserKeepsYourProjectsAndEverything")
    : t("common.thisBrowserDidNotAgreeToKeepIt"));
}

/**
 * @description
 * List what is done with the user's own game: giving the editor its folder in every way the browser has, reading it again,
 * using another one, bringing it back within reach, and forgetting it. What only makes sense once files are known, or while none are, says so.
 *
 * @returns The items
 */
export function listGameItems(): ReadonlyArray<IMenuItem> {
  const { game, reading } = useGameStore.getState();
  const isAway = game?.archives === EArchiveReach.AWAY || game?.archives === EArchiveReach.UNREAD;

  /**
   * @description
   * Tell why something cannot be done with the game now
   *
   * @param otherwise - The reason, when no folder is being read
   * @returns The reason, or null when it can be done
   */
  const explain = (otherwise: TNullable<string>): TNullable<string> => reading === null ? otherwise : t("commandMenu.yourGamesFilesAreBeingRead");
  const known = explain(game === null ? t("commandMenu.thereAreNoGameFilesYet") : null);

  return [
    ...game === null && hasDirectoryPicker()
      ? [{ ...GAME, id: "game:pick", title: t("commandMenu.pickTheGameFolder"), words: t("commandMenu.gtaSanAndreasFontsTexturesLoadThe"), problem: explain(null), run: () => void pickGameFolder(EGameReading.REPLACE) }]
      : [],
    ...game === null && hasFolderInput()
      ? [{ ...GAME, id: "game:choose-folder", title: t("commandMenu.chooseTheGameFolder"), words: t("commandMenu.gtaSanAndreasFontsTexturesLoadThe2"), problem: explain(null), run: () => void askForGame(true) }]
      : [],
    ...game === null
      ? [{ ...GAME, id: "game:choose-files", title: t("commandMenu.chooseGameFiles"), words: t("commandMenu.fontsTxdFontsDatGtaSanAndreas"), problem: explain(null), run: () => void askForGame(false) }]
      : [],
    {
      ...GAME,
      id: "game:again",
      title: t("commandMenu.readTheGameFolderAgain"),
      words: t("commandMenu.refreshReloadUpdate"),
      problem: known,
      run: () => {
        useDialogStore.getState().openSettings(ESettingsSection.GAME);
        void readGameAgain();
      },
    },
    { ...GAME, id: "game:replace", title: t("commandMenu.useAnotherGameFolder"), words: t("commandMenu.changeReplaceOtherGame"), problem: known, run: () => askInSettings(EGameReading.REPLACE) },
    { ...GAME, id: "game:back", title: t("commandMenu.bringTheGameFolderBack"), words: t("commandMenu.archivesOutOfReachModelsWeaponIcons"), problem: known ?? (isAway ? null : t("commandMenu.itIsWithinReach")), run: () => void bringFolderBack() },
    { ...GAME, id: "game:forget", title: t("commandMenu.forgetTheGameFiles"), words: t("commandMenu.removeDeleteClear"), problem: known, run: () => void forgetGame() },
  ];
}

/**
 * @description
 * List what is done with what the browser keeps: looking at it, letting go of what can be spared, and asking the browser to keep it for good
 *
 * @returns The items
 */
export function listStorageItems(): ReadonlyArray<IMenuItem> {
  const { persistence } = useAppStore.getState();
  const kept = persistence === EPersistence.KEPT ? t("commandMenu.thisBrowserKeepsItAlready") : t("commandMenu.thisBrowserDoesNotSayHowLong");

  return [
    { ...GAME, id: "storage:show", title: t("common.whatThisBrowserKeeps"), words: t("commandMenu.storageDiskSpaceSize"), run: () => useDialogStore.getState().openSettings(ESettingsSection.GAME) },
    { ...GAME, id: "storage:unused", title: t("common.letGoOfWhatNoProjectUses"), words: t("commandMenu.storageCleanFreeUpSpaceUnused"), run: () => void letUnusedGo() },
    { ...GAME, id: "storage:models", title: t("common.letGoOfTheModels"), words: t("commandMenu.storageCleanFreeUpSpace"), run: () => void letModelsGo() },
    { ...GAME, id: "storage:persist", title: t("common.askTheBrowserToKeepItForGood"), words: t("commandMenu.storagePersistentPermanent"), problem: persistence === EPersistence.LOOSE ? null : kept, run: () => void keepForGood() },
  ];
}

/**
 * @description
 * List what is done with the custom models of the project: the dialog that adds one, and for each the files it is given and the way to take it out
 *
 * @returns The items
 */
export function listCustomItems(): ReadonlyArray<IMenuItem> {
  const { customs } = useCustomStore.getState();

  return [
    {
      ...CUSTOMS,
      id: "customs:open",
      title: t("common.manageCustomModels"),
      place: t("common.document"),
      words: t("commandMenu.addACustomModelDffTxdAddcharmodel"),
      value: t("commandMenu.countCustom", { count: customs.length }),
      problem: explainStart(),
      run: () => useDialogStore.getState().openCustoms(),
    },
    ...customs.flatMap((custom): ReadonlyArray<IMenuItem> => {
      const name = getCustomName(custom);
      const mark = { kind: EMenuMark.MODEL, model: custom.model };

      return [
        { ...CUSTOMS, id: `customs:give:${custom.model}`, title: t("common.giveNameOtherFiles", { name }), words: String(custom.model), mark, rare: true, run: () => useDialogStore.getState().openCustoms(custom.model) },
        { ...CUSTOMS, id: `customs:remove:${custom.model}`, title: t("common.removeName", { name }), words: String(custom.model), mark, rare: true, run: () => removeCustom(custom) },
      ];
    }),
  ];
}
