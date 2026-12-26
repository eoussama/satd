import type { TNullable } from "@eoussama/core";

import type { TGameReading } from "../enums/game-reading.enum.ts";
import type { IMenuItem } from "../types/menu.type.ts";

import { useAppStore } from "../../state/app.state.ts";
import { useCustomStore } from "../../state/custom.state.ts";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { letModelsGo, letUnusedGo } from "../cleaning/clean.helper.ts";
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
import { askPersistence } from "../storage/persistence.helper.ts";
import { notify } from "../toast/toast.helper.ts";



/**
 * @description
 * What everything about the user's own game has in the menu
 */
const GAME = { group: EMenuGroup.GAME, place: "Settings, Game files" } as const;

/**
 * @description
 * What everything about the custom models of the project has in the menu
 */
const CUSTOMS = { group: EMenuGroup.GAME, place: "Custom models" } as const;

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
    ? "This browser keeps your projects and everything else until you clear it"
    : "This browser did not agree to keep it. Some agree once SATD is installed as an app, or was used for a while. Until then, save what matters to files.");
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
  const explain = (otherwise: TNullable<string>): TNullable<string> => reading === null ? otherwise : "Your game's files are being read";
  const known = explain(game === null ? "There are no game files yet" : null);

  return [
    ...game === null && hasDirectoryPicker()
      ? [{ ...GAME, id: "game:pick", title: "Pick the game folder", words: "gta, san andreas, fonts, textures, load the game", problem: explain(null), run: () => void pickGameFolder(EGameReading.REPLACE) }]
      : [],
    ...game === null && hasFolderInput()
      ? [{ ...GAME, id: "game:choose-folder", title: "Choose the game folder", words: "gta, san andreas, fonts, textures, load the game, upload", problem: explain(null), run: () => void askForGame(true) }]
      : [],
    ...game === null
      ? [{ ...GAME, id: "game:choose-files", title: "Choose game files", words: "fonts.txd, fonts.dat, gta, san andreas, textures", problem: explain(null), run: () => void askForGame(false) }]
      : [],
    {
      ...GAME,
      id: "game:again",
      title: "Read the game folder again",
      words: "refresh, reload, update",
      problem: known,
      run: () => {
        useDialogStore.getState().openSettings(ESettingsSection.GAME);
        void readGameAgain();
      },
    },
    { ...GAME, id: "game:replace", title: "Use another game folder", words: "change, replace, other game", problem: known, run: () => askInSettings(EGameReading.REPLACE) },
    { ...GAME, id: "game:back", title: "Bring the game folder back", words: "archives, out of reach, models, weapon icons", problem: known ?? (isAway ? null : "It is within reach"), run: () => void bringFolderBack() },
    { ...GAME, id: "game:forget", title: "Forget the game files", words: "remove, delete, clear", problem: known, run: () => void forgetGame() },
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
  const kept = persistence === EPersistence.KEPT ? "This browser keeps it already" : "This browser does not say how long it keeps it";

  return [
    { ...GAME, id: "storage:show", title: "What this browser keeps", words: "storage, disk, space, size", run: () => useDialogStore.getState().openSettings(ESettingsSection.GAME) },
    { ...GAME, id: "storage:unused", title: "Let go of what no project uses", words: "storage, clean, free up space, unused", run: () => void letUnusedGo() },
    { ...GAME, id: "storage:models", title: "Let go of the models", words: "storage, clean, free up space", run: () => void letModelsGo() },
    { ...GAME, id: "storage:persist", title: "Ask the browser to keep it for good", words: "storage, persistent, permanent", problem: persistence === EPersistence.LOOSE ? null : kept, run: () => void keepForGood() },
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
      title: "Manage custom models",
      place: "Document",
      words: "add a custom model, dff, txd, AddCharModel, AddSimpleModel, server models",
      value: `${customs.length} custom`,
      run: () => useDialogStore.getState().openCustoms(),
    },
    ...customs.flatMap((custom): ReadonlyArray<IMenuItem> => {
      const name = getCustomName(custom);
      const mark = { kind: EMenuMark.MODEL, model: custom.model };

      return [
        { ...CUSTOMS, id: `customs:give:${custom.model}`, title: `Give ${name} other files`, words: String(custom.model), mark, rare: true, run: () => useDialogStore.getState().openCustoms(custom.model) },
        { ...CUSTOMS, id: `customs:remove:${custom.model}`, title: `Remove ${name}`, words: String(custom.model), mark, rare: true, run: () => removeCustom(custom) },
      ];
    }),
  ];
}
