import type { TNullable } from "@eoussama/core";
import type { IPreviewCommand } from "@satd/layout";
import type { IPreview } from "@satd/model";

import type { TWork } from "../preview/work.helper.ts";
import type { IThumbnail } from "../types/game.type.ts";

import { EModelGroup } from "@satd/catalog";
import { ECommandKind } from "@satd/layout";
import { useGameStore } from "../../state/game.state.ts";
import { useModelStore } from "../../state/model.state.ts";
import { VIEWS } from "../consts/model-view.const.ts";
import { PORTRAIT_LIMIT, PORTRAIT_SIZE } from "../consts/portrait.const.ts";
import { EModelView } from "../enums/model-view.enum.ts";
import { getGameClient } from "../game/client.helper.ts";
import { offerWork, startWork } from "../preview/work.helper.ts";



/**
 * @description
 * Told of the picture of a model once it is there, or that there is none
 */
type TShow = (portrait: TNullable<IThumbnail>) => void;

/**
 * @description
 * How a skin and a weapon are shown in a list: a skin from the front, as it stands, and a weapon from its side and slanted,
 * further away than a preview starts: a rifle and a sword are longer than the picture is wide there.
 * Everything else is shown from three quarters.
 */
const LOOKS: Readonly<Record<string, Pick<IPreview, "rotation" | "zoom">>> = {
  [EModelGroup.SKIN]: { rotation: VIEWS[EModelView.FRONT], zoom: 1 },
  [EModelGroup.WEAPON]: { rotation: { x: 0, y: -45, z: 0 }, zoom: 2 },
};

/**
 * @description
 * The pictures that were made, and the models that turned out to have none, in the order they were made in
 */
const made = new Map<number, TNullable<IThumbnail>>();

/**
 * @description
 * The models a picture is waited for of, by whoever shows them now, in the order they came to be shown
 */
const waiting = new Map<number, Set<TShow>>();

/**
 * @description
 * What the pictures were made of: when the game was read, and what of it was within reach.
 * With anything else they are made anew.
 */
let origin = "";

/**
 * @description
 * Let go of the pictures if the game is no longer the one they were made of
 */
function checkOrigin(): void {
  const { game } = useGameStore.getState();
  const now = game === null ? "" : `${game.readAt} ${game.archives}`;

  if (now !== origin) {
    origin = now;
    made.clear();
  }
}

/**
 * @description
 * Give the command that would paint a model as it is shown in a list, on nothing
 *
 * @param model - The number of the model
 * @returns The command
 */
export function toPortraitCommand(model: number): IPreviewCommand {
  const look = LOOKS[useModelStore.getState().find?.(model)?.group ?? ""] ?? { rotation: VIEWS[EModelView.QUARTER], zoom: 1 };

  return {
    kind: ECommandKind.PREVIEW,
    textdrawId: "",
    rectangle: { left: 0, top: 0, right: 0, bottom: 0 },
    preview: { model, ...look, vehicleColors: [-1, -1] },
    backgroundColor: 0x00000000,
    color: 0xFFFFFFFF,
  };
}

/**
 * @description
 * Find the next model a picture is waited for of: the one that has been shown the longest.
 * One that is no longer shown is not waited for, so a list that is scrolled past asks for nothing it scrolled past.
 *
 * @returns What asks the worker for it, or null when no picture is waited for
 */
function takePortrait(): TNullable<TWork> {
  const [model] = waiting.keys();

  if (model === undefined) {
    return null;
  }

  return async () => {
    checkOrigin();

    const asked = origin;
    const portrait = await getGameClient().portrait(toPortraitCommand(model), PORTRAIT_SIZE).catch(() => null);

    if (asked === origin) {
      made.set(model, portrait);
    }

    for (const oldest of made.keys()) {
      if (made.size <= PORTRAIT_LIMIT) {
        break;
      }

      made.delete(oldest);
    }

    waiting.get(model)?.forEach(show => show(portrait));
    waiting.delete(model);
  };
}

offerWork(1, takePortrait);

/**
 * @description
 * Show the picture of a model as soon as there is one: at once when it was made before, and otherwise when its turn comes,
 * after the previews of the document. It is waited for until whoever shows it stops.
 *
 * @param model - The number of the model
 * @param show - Told of the picture, or that the model has none
 * @returns Stops the waiting
 */
export function watchPortrait(model: number, show: TShow): () => void {
  checkOrigin();

  const portrait = made.get(model);

  if (portrait !== undefined) {
    show(portrait);

    return () => {};
  }

  const shows = waiting.get(model) ?? new Set();

  waiting.set(model, shows.add(show));
  startWork();

  return () => {
    shows.delete(show);

    if (shows.size === 0 && waiting.get(model) === shows) {
      waiting.delete(model);
    }
  };
}

/**
 * @description
 * Let go of the picture of a model that is no longer what it was, as a custom model whose files were given anew
 *
 * @param model - The number of the model
 */
export function forgetPortrait(model: number): void {
  made.delete(model);
}
