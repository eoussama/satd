import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";

import type { TMenuTrial } from "../types/menu.type.ts";
import type { IListedPalette } from "../types/palette.type.ts";
import type { ISettings } from "../types/settings.type.ts";
import type { IViewState } from "../types/state/view-state.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { getSelectedTextDraws } from "../document/selection.helper.ts";
import { listPalettes } from "../palette/list.helper.ts";
import { setOnlyShown, showOnly } from "../project/shown.helper.ts";



/*
 * How values show on the canvas while they are gone through in the command menu, and how everything is put back.
 * - A property of what is selected is shown in a gesture, as a color is while it is dragged over the picker. The gesture is always
 *   given up in the end, and a value that is chosen is then set the way the properties set it, as one step of the history.
 * - The screen, the zoom, the background and the hover color are put back as they were, with where the document was looked at from.
 * - The settings are put back whole. The browser never has the ones that only show.
 * What the menu says is set now is read from here, so that a value that only shows is not taken for it.
 */

/**
 * @description
 * What of the view is put back
 */
type TViewBefore = Pick<IViewState, "background" | "camera" | "hoverColor" | "hoverNamed" | "screen">;

/**
 * @description
 * The view as it was when values of it began to be shown, or null while none is
 */
let view: TNullable<TViewBefore> = null;

/**
 * @description
 * The settings as they were when values of them began to be shown, or null while none is
 */
let settings: TNullable<ISettings> = null;

/**
 * @description
 * Make what shows values of a property of what is selected
 *
 * @param action - What a change of the property is called
 * @returns What begins to show them
 */
export function toDocumentTrial(action: string): TMenuTrial {
  return () => {
    useDocumentStore.getState().beginGesture(action);

    return () => useDocumentStore.getState().cancelGesture();
  };
}

/**
 * @description
 * Show values of the view: the target screen, the zoom, what lies behind the TextDraws, and the color what a player points at takes
 *
 * @returns Puts the view back as it was
 */
export function beginViewTrial(): () => void {
  const { background, camera, hoverColor, hoverNamed, screen } = useViewStore.getState();

  view = { background, camera, hoverColor, hoverNamed, screen };

  return () => {
    const now = useViewStore.getState();

    view = null;

    if (now.background !== background || now.camera !== camera || now.hoverColor !== hoverColor || now.hoverNamed !== hoverNamed || now.screen !== screen) {
      now.restore(screen, camera, background, hoverColor, hoverNamed);
    }
  };
}

/**
 * @description
 * Show values of the settings
 *
 * @returns Puts the settings back as they were
 */
export function beginSettingsTrial(): () => void {
  const before = useSettingsStore.getState().settings;

  settings = before;

  return () => {
    settings = null;
    useSettingsStore.getState().replace(before);
  };
}

/**
 * @description
 * Values that are gone through on a level of the menu
 */
export interface IOpenTrial {

  /**
   * @description
   * Show a value on the canvas in the next frame, in place of the one that shows. The row it is of is lit before that,
   * so that a key that is held goes down the list as quickly as anywhere else.
   *
   * @param show - Shows the value, or null to show everything as it is set
   */
  readonly show: (show: TNullable<() => void>) => void;

  /**
   * @description
   * Put everything back as it was, at once, and show nothing more
   */
  readonly stop: () => void;
}

/**
 * @description
 * Begin going through values on a level of the menu. Nothing shows until a value is asked for.
 *
 * @param trial - Begins to show values, and gives what puts everything back
 * @returns What shows a value, and what ends it
 */
export function openTrial(trial: TMenuTrial): IOpenTrial {
  let putBack: TNullable<() => void> = null;
  let frame = 0;

  /**
   * @description
   * Put everything back as it was, if something else shows
   */
  const end = (): void => {
    const back = putBack;

    putBack = null;

    if (back !== null) {
      setOnlyShown(null);
      showOnly(back);
    }
  };

  return {
    show: (show) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (show === null) {
          end();
        }
        else {
          setOnlyShown(end);
          showOnly(() => {
            putBack ??= trial();
            show();
          });
        }
      });
    },
    stop: () => {
      cancelAnimationFrame(frame);
      end();
    },
  };
}

/**
 * @description
 * Read the selected TextDraws as they are set, whatever only shows on the canvas
 *
 * @returns The TextDraws, in the order of the document
 */
export function readSelected(): ReadonlyArray<ITextDraw> {
  const { history, selection } = useDocumentStore.getState();

  return getSelectedTextDraws({ history: history.gesture?.origin ?? history, selection });
}

/**
 * @description
 * Read the palettes there are for the project as it is set, whatever only shows on the canvas
 *
 * @returns Each, those of the project first
 */
export function readPalettes(): ReadonlyArray<IListedPalette> {
  const { history } = useDocumentStore.getState();

  return listPalettes((history.gesture?.origin ?? history).present.state, usePaletteStore.getState().palettes);
}

/**
 * @description
 * Read the view as it is set, whatever only shows on the canvas
 *
 * @returns The target screen, the camera, the background and the hover color
 */
export function readView(): TViewBefore {
  return view ?? useViewStore.getState();
}

/**
 * @description
 * Read the settings as they are set, whatever only shows
 *
 * @returns The settings
 */
export function readMenuSettings(): ISettings {
  return settings ?? useSettingsStore.getState().settings;
}
