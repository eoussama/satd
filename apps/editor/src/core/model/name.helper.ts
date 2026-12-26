import type { TNullable } from "@eoussama/core";

import { useCustomStore } from "../../state/custom.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useModelStore } from "../../state/model.state.ts";
import { getCustomName } from "../custom/entry.helper.ts";
import { getGameClient } from "../game/client.helper.ts";
import { toModelNumber } from "../preview/command.helper.ts";



/**
 * @description
 * When the game was read whose names were asked for last, which tells whether they are those of the game that is known now,
 * or null when none were asked for
 */
let asked: TNullable<number> = null;

/**
 * @description
 * Tell what a model is called: a custom model of the project by its file, any other by the name people know it by,
 * and otherwise by the one the definition files of the user's game give it, as far as those are known by now.
 * The catalog of the names people know is loaded a moment after the editor shows.
 *
 * @param model - The model number, as a script gives it
 * @returns Its name, or null when nothing names it
 */
export function getModelName(model: number): TNullable<string> {
  const id = toModelNumber(model);
  const custom = useCustomStore.getState().customs.find(entry => entry.model === id);
  const { find, names } = useModelStore.getState();

  return custom === undefined ? find?.(id)?.name ?? names.get(id) ?? null : getCustomName(custom);
}

/**
 * @description
 * Read what the definition files of the user's game call its models, unless that was done for the game as it is known now.
 * They arrive a moment later, and whatever draws a name is told then.
 */
export function requestModelNames(): void {
  const { game } = useGameStore.getState();

  if (game === null || asked === game.readAt) {
    return;
  }

  const { readAt } = game;

  asked = readAt;

  void getGameClient().names().then(({ ids, names }) => {
    if (asked === readAt && ids.length > 0) {
      const list = names.split("\n");

      useModelStore.getState().take(new Map(Array.from(ids, (id, index) => [id, list[index] ?? ""])));
      useGameStore.getState().bump();
    }
  }, () => {
    // A worker that broke down gives no name. The numbers say enough, and the names are asked for again the next time.
    asked = null;
  });
}

/**
 * @description
 * Let go of what the user's game calls its models: its files are no longer the ones the names were read from.
 * They are asked for again when something shows a model nobody else has a name for.
 */
export function forgetModelNames(): void {
  asked = null;

  if (useModelStore.getState().names.size > 0) {
    useModelStore.getState().take(new Map());
  }
}
