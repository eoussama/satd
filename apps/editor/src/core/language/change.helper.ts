import type { TLanguage } from "@satd/language";

import { getLanguage } from "@satd/language";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { reloadEditor } from "../app/worker.helper.ts";
import { REOPEN_STORAGE_KEY, SETUP_STORAGE_KEY } from "../consts/storage.const.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { ESettingsSection } from "../enums/settings-section.enum.ts";
import { EStorageArea } from "../enums/storage-area.enum.ts";
import { readStorage, removeStorage, writeStorage } from "../storage/storage.helper.ts";



/**
 * @description
 * Choose the language the editor speaks, which it is opened again for with everything kept: what it says is read once, as it starts.
 * The setup or the settings are open again after that. An editor that speaks it already stays as it is, and so does one whose project
 * can be kept nowhere else, which is said.
 *
 * @param language - The language
 * @returns A promise that settles once the page is being opened again, or stays as it is
 */
export async function changeLanguage(language: TLanguage): Promise<void> {
  const { setEditor, settings: { editor } } = useSettingsStore.getState();

  setEditor({ language });

  if (language === getLanguage()) {
    return;
  }

  const { dialog, settings } = useDialogStore.getState();
  const key = dialog === EDialog.SETUP ? SETUP_STORAGE_KEY : settings ? REOPEN_STORAGE_KEY : null;
  const before = key === null ? false : readStorage(key, value => value === true, EStorageArea.WINDOW);

  if (key !== null) {
    writeStorage(key, true, EStorageArea.WINDOW);
  }

  if (!await reloadEditor()) {
    setEditor({ language: editor.language });

    if (key !== null && !before) {
      removeStorage(key, EStorageArea.WINDOW);
    }
  }
}

/**
 * @description
 * Open the settings again on the section that has the language, where they were as the editor was opened again to speak another one
 */
export function reopenSettings(): void {
  if (readStorage(REOPEN_STORAGE_KEY, value => value === true, EStorageArea.WINDOW)) {
    removeStorage(REOPEN_STORAGE_KEY, EStorageArea.WINDOW);
    useDialogStore.getState().openSettings(ESettingsSection.EDITOR);
  }
}
