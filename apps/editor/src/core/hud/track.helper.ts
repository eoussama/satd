import type { TNullable } from "@eoussama/core";

import type { ISize } from "@satd/viewport";
import type { IHudImage, IHudKit } from "../types/hud.type.ts";
import type { IHudSettings } from "../types/settings.type.ts";

import { t } from "@satd/language";
import { useGameStore } from "../../state/game.state.ts";
import { useHudStore } from "../../state/hud.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { askForPart } from "../app/ask.helper.ts";
import { HUD_PART } from "../consts/part.const.ts";
import { isAnyHudShown } from "./parts.helper.ts";



/**
 * @description
 * Keep the pictures of what the game and SA-MP show those of the settings, of the target screen and of what is known of the game,
 * for the stage to draw. Nothing is loaded, read or painted while none of it shows. What paints it is loaded the first time a part does,
 * and what it paints with is read out of the user's game where there is one. Until the new pictures are there the last ones stay.
 *
 * @returns Stops keeping them
 */
export function trackHud(): () => void {
  let paint: TNullable<(hud: IHudSettings, screen: ISize, kit: IHudKit) => Array<IHudImage>> = null;
  let turn = 0;

  /**
   * @description
   * Bring the pictures up to what shows now
   *
   * @returns A promise that settles once they are, or once something else is on its way to do it
   */
  const update = async (): Promise<void> => {
    const mine = ++turn;

    if (!isAnyHudShown(useSettingsStore.getState().settings.hud)) {
      useHudStore.getState().show([]);

      return;
    }

    const painter = HUD_PART.get() ?? await askForPart(HUD_PART, t("common.whatTheGameShows"), () => void update());
    const kit = await painter?.getHudKit() ?? null;

    // Something changed while it was loaded or read, and the change brings the pictures up to date itself.
    if (painter === null || kit === null || mine !== turn) {
      return;
    }

    paint ??= painter.createHudPainter();
    useHudStore.getState().show(paint(useSettingsStore.getState().settings.hud, useViewStore.getState().screen, kit));
  };

  const unsubscribes = [
    useSettingsStore.subscribe((state, previous) => state.settings.hud !== previous.settings.hud && void update()),
    useViewStore.subscribe((state, previous) => state.screen !== previous.screen && void update()),
    useGameStore.subscribe((state, previous) => state.game !== previous.game && void update()),
  ];

  void update();

  return () => {
    turn++;
    unsubscribes.forEach(unsubscribe => unsubscribe());
  };
}
