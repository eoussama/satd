import type { TNullable } from "@eoussama/core";

import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { listUses } from "../cleaning/uses.helper.ts";
import { HUD_LIBRARIES } from "../consts/hud.const.ts";
import { KEEP_DELAY } from "../consts/preview.const.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { getGameClient } from "../game/client.helper.ts";
import { notify } from "../toast/toast.helper.ts";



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
 * and what the HUD that shows over the screen does, and say so when it cannot. The TextDraws that are hidden count too.
 *
 * @returns A promise that settles once it is kept, or was said not to be
 */
async function keepUsed(): Promise<void> {
  timer = null;

  if (useGameStore.getState().game === null) {
    return;
  }

  const { models, libraries } = listUses([useDocumentStore.getState().history.present.state], []);
  const failure = await getGameClient().keep(Array.from(models), [...libraries, ...HUD_LIBRARIES]).catch(() => null);

  if (failure !== null && failure !== told) {
    notify(`This browser could not keep the models of this project. ${failure} They show until this window is closed, and need your game folder after that.`, { tone: EToastTone.ERROR });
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
