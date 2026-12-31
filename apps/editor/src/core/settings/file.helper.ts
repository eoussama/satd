import type { ISettings } from "../types/settings.type.ts";

import { useSettingsStore } from "../../state/settings.state.ts";
import { keepNewPicture, takeNewPicture } from "../background/new-picture.helper.ts";
import { SETTINGS_FILE } from "../consts/file.const.ts";
import { RESET_SETTINGS_QUESTION, RESET_SHORTCUTS_QUESTION } from "../consts/question.const.ts";
import { DEFAULT_SETTINGS, SETTINGS_FILE_NAME } from "../consts/settings.const.ts";
import { askFirst } from "../dialog/question.helper.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EConfirmation } from "../enums/confirmation.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { openFile, saveFile } from "../file/file.helper.ts";
import { describeFileError } from "../file/problem.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { parseSettings, serializeSettings, toLeftSettings } from "./settings.helper.ts";



/**
 * @description
 * Take other settings in place of the current ones, and say so in a toast that offers to bring the current ones back
 *
 * @param settings - The settings to take
 * @param message - What the toast says
 * @param putBack - Brings back what went with the current ones, nothing unless given
 */
function swap(settings: ISettings, message: string, putBack: () => void = () => {}): void {
  const { displaced, replace, settings: current } = useSettingsStore.getState();
  const previous = toLeftSettings(current, displaced);

  replace(settings);
  notify(message, {
    action: {
      label: "Undo",
      run: () => {
        replace(previous);
        putBack();
      },
    },
  });
}

/**
 * @description
 * Save the settings as a file, for another browser to take or to keep them by. The user is asked where
 * where the browser can ask, and the file is downloaded elsewhere. A file that cannot be written is said so.
 *
 * @returns A promise that settles once the file is saved, or the user gave up
 */
export async function exportSettings(): Promise<void> {
  const { displaced, settings } = useSettingsStore.getState();
  const [error, saved] = await saveFile(SETTINGS_FILE, SETTINGS_FILE_NAME, serializeSettings(toLeftSettings(settings, displaced)), null);

  if (error !== null) {
    notify(`The settings could not be exported. ${describeFileError(error)}`, { tone: EToastTone.ERROR });
  }
  else if (saved !== null) {
    notify(`Settings exported to ${saved.name}`);
  }
}

/**
 * @description
 * Take the settings of a file the user picks, in place of the current ones. The file is not trusted:
 * one that is not settings this build reads is refused, with what is wrong with it, and changes nothing.
 * What it takes is in force at once, and can be taken back from the toast that says so.
 *
 * @returns A promise that settles once the settings are taken or refused, or the user gave up
 */
export async function importSettings(): Promise<void> {
  const [failure, file] = await openFile(SETTINGS_FILE);

  if (failure !== null) {
    notify(`The file could not be read. ${describeFileError(failure)}`, { tone: EToastTone.ERROR });

    return;
  }

  if (file === null) {
    return;
  }

  const [error, settings] = parseSettings(file.text);

  if (error !== null) {
    notify(`${file.name} was not imported. ${error.message}`, { tone: EToastTone.ERROR });
  }
  else {
    swap(settings, `Settings imported from ${file.name}`);
  }
}

/**
 * @description
 * Put every setting back to its default, once the user has agreed to it where the settings have the editor ask.
 * The settings that were can be brought back from the toast that says so, with the user's own picture for new projects, which the browser lets go of.
 *
 * @returns A promise that settles once the settings are reset, or the user said no
 */
export async function resetSettings(): Promise<void> {
  if (await askFirst(EConfirmation.RESET_SETTINGS, RESET_SETTINGS_QUESTION) === EAnswer.CONFIRM) {
    // The browser can take its time to answer, and the settings do not wait for that.
    const picture = takeNewPicture();

    swap(DEFAULT_SETTINGS, "Settings reset", () => void picture.then(async taken => taken !== null && keepNewPicture(taken)));
    await picture;
  }
}

/**
 * @description
 * Give every command back the shortcuts it started with, once the user has agreed to it where the settings have the editor ask.
 * The shortcuts that were can be brought back from the toast that says so, and nothing else of the settings with them.
 *
 * @returns A promise that settles once the shortcuts are reset, or the user said no
 */
export async function resetShortcuts(): Promise<void> {
  if (await askFirst(EConfirmation.RESET_SETTINGS, RESET_SHORTCUTS_QUESTION) === EAnswer.CONFIRM) {
    const { settings, setShortcuts } = useSettingsStore.getState();
    const previous = settings.shortcuts;

    setShortcuts({});
    notify("Shortcuts reset", { action: { label: "Undo", run: () => useSettingsStore.getState().setShortcuts(previous) } });
  }
}
