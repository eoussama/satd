import type { TNullable } from "@eoussama/core";

import type { IBackground } from "../types/background.type.ts";
import type { IPictureRecord } from "../types/picture.type.ts";

import { t } from "@satd/language";
import { useNewPictureStore } from "../../state/new-picture.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { NEW_PICTURE_ID } from "../consts/background.const.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { pickFile } from "../file/file.helper.ts";
import { writePicture } from "../storage/pictures.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { readPictureFile, takePicture } from "./picture.helper.ts";
import { withPicture } from "./scene.helper.ts";



/**
 * @description
 * How many times a picture was chosen for new projects, or let go of, which tells the last of them from those before: a large picture is read for longer than a small one
 */
let turn = 0;

/**
 * @description
 * Have the browser keep a picture for new projects, in place of the one it has for them, and say so where it does not
 *
 * @param record - The picture
 * @returns A promise that settles with whether it is kept
 */
export async function keepNewPicture(record: IPictureRecord): Promise<boolean> {
  const [failure] = await writePicture(NEW_PICTURE_ID, record);

  if (failure !== null) {
    notify(t("background.thisBrowserCouldNotKeepThePicture", { message: failure.message }), { tone: EToastTone.ERROR });

    return false;
  }

  useNewPictureStore.getState().change();

  return true;
}

/**
 * @description
 * Ask the user for a picture of their own to lay new projects over, such as a screenshot of their server, and have the browser keep it.
 * It stays there: neither the settings nor a file has it. What is no picture, or too large, is refused as it is for a project.
 * Whoever picks something else to lie behind new projects while it is read stays with that, and has the picture for later.
 * Of several that are chosen one after the other the last one stays.
 *
 * @param take - Has new projects laid over it
 * @returns A promise that settles once it is kept, was refused, or the user gave up
 */
export async function chooseNewPicture(take: (background: IBackground) => void): Promise<void> {
  const file = await pickFile("image/*");

  if (file === null) {
    return;
  }

  const mine = ++turn;
  const { background } = useSettingsStore.getState().settings.editor;
  const read = await readPictureFile(file);

  if (read !== null && mine === turn && await keepNewPicture(read[0]) && mine === turn && useSettingsStore.getState().settings.editor.background === background) {
    take(withPicture(background, null));
  }
}

/**
 * @description
 * Let go of the picture for new projects, as the settings are reset, and hand it back for that to be undone with
 *
 * @returns A promise that settles with the picture, or with null when the browser had none
 */
export async function takeNewPicture(): Promise<TNullable<IPictureRecord>> {
  // One that is still being read is not to be there after that.
  turn++;

  const record = await takePicture(NEW_PICTURE_ID);

  useNewPictureStore.getState().change();

  return record;
}
