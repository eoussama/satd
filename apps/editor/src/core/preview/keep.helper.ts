import type { TNullable } from "@eoussama/core";

import { isPreviewFont, isSpriteFont, splitSpriteText } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { KEEP_DELAY } from "../consts/preview.const.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { getGameClient } from "../game/client.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { toModelNumber } from "./command.helper.ts";



/**
 * @description
 * Waits for the document to rest before what it uses is kept, or null while nothing new was read
 */
let timer: TNullable<ReturnType<typeof setTimeout>> = null;

/**
 * @description
 * What was last said of why the browser could not keep it, so that it is said once
 */
let told: TNullable<string> = null;

/**
 * @description
 * Have the browser keep what was read of the game for the models and the sprites the document uses,
 * and say so when it cannot. The TextDraws that are hidden count too.
 *
 * @returns A promise that settles once it is kept, or was said not to be
 */
async function keepUsed(): Promise<void> {
  timer = null;

  if (useGameStore.getState().game === null) {
    return;
  }

  const { textdraws } = useDocumentStore.getState().history.present.state;
  const models = textdraws.flatMap(({ font, preview }) => isPreviewFont(font) ? [toModelNumber(preview.model)] : []);
  const libraries = textdraws.flatMap(({ font, text }) => isSpriteFont(font) ? splitSpriteText(text)?.library ?? [] : []);
  const failure = await getGameClient().keep(Array.from(new Set(models)), Array.from(new Set(libraries))).catch(() => null);

  if (failure !== null && failure !== told) {
    notify(`The models of this project could not be kept. ${failure} They show until this window is closed.`, { tone: EToastTone.ERROR });
  }

  told = failure;
}

/**
 * @description
 * Have what the document uses of the game kept a moment from now, once something new of it was read.
 * It waits until nothing more is read for a moment: a model number that is scrubbed passes many models,
 * and only the one it comes to rest on is kept.
 */
export function keepSoon(): void {
  if (timer !== null) {
    clearTimeout(timer);
  }

  timer = setTimeout(() => void keepUsed(), KEEP_DELAY);
}
