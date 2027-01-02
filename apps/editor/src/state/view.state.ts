import type { TNullable } from "@eoussama/core";
import type { INamedColor, TColor } from "@satd/model";
import type { ICamera, IPoint, IRect, ISize } from "@satd/viewport";

import type { TViewOption } from "../core/enums/view-option.enum.ts";
import type { IBackground } from "../core/types/background.type.ts";
import type { IViewState } from "../core/types/state/view-state.type.ts";

import { isSameNamed } from "@satd/model";
import { createCamera, panBy, zoomBy, zoomIn, zoomOut, zoomTo } from "@satd/viewport";
import { create } from "zustand";
import { DEFAULT_BACKGROUND } from "../core/consts/background.const.ts";
import { DEFAULT_HOVER_COLOR } from "../core/consts/play.const.ts";
import { isSameBackground } from "../core/view/background.helper.ts";
import { fitView, getViewCenter, isSameCamera } from "../core/view/camera.helper.ts";
import { clampGridSize, isSameViewOptions } from "../core/view/options.helper.ts";
import { clampScreen, hasSize, isSameSize } from "../core/view/screen.helper.ts";
import { getScreenRect } from "../core/view/units.helper.ts";
import { useSettingsStore } from "./settings.state.ts";



/**
 * @description
 * The stage while there is none
 */
const NO_STAGE: IRect = { x: 0, y: 0, width: 0, height: 0 };

/**
 * @description
 * State management store for the view: the camera, the stage, the target screen and the view options.
 * It starts with the target screen a new project has and the view options the settings kept,
 * and a camera that is fitted once the stage is measured.
 */
export const useViewStore = create<IViewState>((set, get) => {
  /**
   * @description
   * Take a camera as the current one, unless it shows the world the way the current one does
   *
   * @param camera - The camera after a change
   */
  const look = (camera: ICamera): void => {
    if (!isSameCamera(camera, get().camera)) {
      set({ camera });
    }
  };

  return {

    /**
     * @description
     * The camera the document is looked at from
     */
    camera: createCamera(),

    /**
     * @description
     * Where the stage is in the window and how large it is, in CSS pixels, as it was last measured with any room, and nothing while the start page shows, where there is none
     */
    stage: NO_STAGE,

    /**
     * @description
     * The target screen: the resolution the game's screen is laid out at, in pixels
     */
    screen: useSettingsStore.getState().settings.editor.screen,

    /**
     * @description
     * What the game's screen shows behind the TextDraws
     */
    background: DEFAULT_BACKGROUND,

    /**
     * @description
     * The color what a player points at takes
     */
    hoverColor: DEFAULT_HOVER_COLOR,

    /**
     * @description
     * Which color of a palette that follows, or null where it follows none
     */
    hoverNamed: null,

    /**
     * @description
     * The view options
     */
    options: useSettingsStore.getState().settings.view,

    /**
     * @description
     * Whether the camera was put where it is, by a fit or by a project that brought its own
     */
    placed: false,

    /**
     * @description
     * Whether the hand tool is on
     */
    hand: false,

    /**
     * @description
     * Whether the browser gave the stage WebGL2, which it is taken to have until the stage finds out otherwise
     */
    webgl: true,

    /**
     * @description
     * Whether the game view paints when it is the view to show, which it is taken to until the stage finds out otherwise
     */
    painting: true,

    /**
     * @description
     * Take where the stage is and how large it is, as measured
     *
     * @param stage - Where the stage is in the window and how large it is, in CSS pixels
     */
    resizeStage(stage: IRect): void {
      const { stage: previous, camera, screen, options, placed } = get();

      // A stage squeezed to nothing shows nothing: the stage that last had room is kept, and the view with it.
      if (!hasSize(stage) || (stage.x === previous.x && stage.y === previous.y && isSameSize(stage, previous))) {
        return;
      }

      if (!hasSize(previous)) {
        // A camera a project brought stays where the project left it. Any other is fitted, now that there is something to fit it in.
        set({ stage, placed: true, camera: placed ? camera : fitView(getScreenRect(screen), stage, options) });
      }
      else {
        // The stage's corner moved in the window by as much as the world has to move back in the stage.
        set({ stage, camera: panBy(camera, { x: previous.x - stage.x, y: previous.y - stage.y }) });
      }
    },

    /**
     * @description
     * Know of no stage anymore, as it went with the project that showed on it. A camera that was fitted is fitted again once there is one.
     */
    leaveStage(): void {
      const { stage, camera, screen, options, placed } = get();

      set({ stage: NO_STAGE, placed: placed && !(hasSize(stage) && isSameCamera(camera, fitView(getScreenRect(screen), stage, options))) });
    },

    /**
     * @description
     * Set the target screen and fit the camera to the game's screen at its new size
     *
     * @param screen - The size of the screen, in pixels
     */
    setScreen(screen: ISize): void {
      const { stage, camera, options, screen: previous } = get();
      const next = clampScreen(screen);

      if (isSameSize(next, previous)) {
        return;
      }

      set({ screen: next, camera: hasSize(stage) ? fitView(getScreenRect(next), stage, options) : camera });
    },

    /**
     * @description
     * Take the target screen, the camera, the background and the hover color of a project that was opened
     *
     * @param screen - The size of the screen of the project, in pixels
     * @param camera - The camera the project was left with, or null when it has none
     * @param background - What the screen of the project shows behind the TextDraws, black unless given
     * @param hoverColor - The color what a player points at takes in the project, the one a new project has unless given
     * @param hoverNamed - Which color of a palette that follows, none unless given
     */
    restore(screen: ISize, camera: TNullable<ICamera>, background: IBackground = DEFAULT_BACKGROUND, hoverColor: TColor = DEFAULT_HOVER_COLOR, hoverNamed: TNullable<INamedColor> = null): void {
      const { stage, options } = get();
      const next = { screen: clampScreen(screen), background, hoverColor, hoverNamed };

      if (camera !== null) {
        set({ ...next, camera, placed: true });
      }
      else if (hasSize(stage)) {
        set({ ...next, camera: fitView(getScreenRect(next.screen), stage, options), placed: true });
      }
      else {
        set({ ...next, placed: false });
      }
    },

    /**
     * @description
     * Set what the game's screen shows behind the TextDraws
     *
     * @param background - What the screen shows, and the color it keeps for when it shows one
     */
    setBackground(background: IBackground): void {
      if (!isSameBackground(background, get().background)) {
        set({ background });
      }
    },

    /**
     * @description
     * Set the color what a player points at takes
     *
     * @param color - The color, alpha included
     * @param named - Which color of a palette it follows, none unless given
     */
    setHoverColor(color: TColor, named: TNullable<INamedColor> = null): void {
      const { hoverColor, hoverNamed } = get();

      if (color !== hoverColor || !isSameNamed(named ?? undefined, hoverNamed ?? undefined)) {
        set({ hoverColor: color, hoverNamed: named });
      }
    },

    /**
     * @description
     * Turn a view option on when it is off, and off when it is on
     *
     * @param option - The option to toggle
     */
    toggleOption(option: TViewOption): void {
      const options = { ...get().options, [option]: !get().options[option] };

      set({ options });
      useSettingsStore.getState().keepViewOptions(options);
    },

    /**
     * @description
     * Set how far apart the lines of the grid are
     *
     * @param size - The size of a cell of the grid, in canvas units
     */
    setGridSize(size: number): void {
      const gridSize = clampGridSize(size);

      if (gridSize === get().options.gridSize) {
        return;
      }

      const options = { ...get().options, gridSize };

      set({ options });
      useSettingsStore.getState().keepViewOptions(options);
    },

    /**
     * @description
     * Turn the hand tool on when it is off, and off when it is on
     */
    toggleHand(): void {
      set({ hand: !get().hand });
    },

    /**
     * @description
     * Take whether the browser gave the stage WebGL2
     *
     * @param works - Whether the stage can paint with WebGL2
     */
    setWebgl(works: boolean): void {
      if (works !== get().webgl) {
        set({ webgl: works });
      }
    },

    /**
     * @description
     * Take whether the game view paints when it is the view to show
     *
     * @param paints - Whether it does
     */
    setPainting(paints: boolean): void {
      if (paints !== get().painting) {
        set({ painting: paints });
      }
    },

    /**
     * @description
     * Move what the stage shows by a distance on the screen
     *
     * @param distance - How far what is shown moves, in CSS pixels
     */
    panBy(distance: IPoint): void {
      look(panBy(get().camera, distance));
    },

    /**
     * @description
     * Multiply the zoom by a factor, keeping the world point under a place of the stage under it
     *
     * @param factor - What the zoom is multiplied by
     * @param anchor - The place that keeps showing the same world point, in CSS pixels from the stage's corner
     */
    zoomBy(factor: number, anchor: IPoint): void {
      look(zoomBy(get().camera, factor, anchor));
    },

    /**
     * @description
     * Set the zoom, around the middle of the view
     *
     * @param zoom - The zoom to set, where 1 is 100%
     */
    zoomTo(zoom: number): void {
      const { camera, stage, options } = get();

      look(zoomTo(camera, zoom, getViewCenter(stage, options)));
    },

    /**
     * @description
     * Step the zoom in to the next stop, keeping the world point under a place of the stage under it
     *
     * @param anchor - The place, in CSS pixels from the stage's corner, the middle of the view unless given
     */
    zoomIn(anchor?: IPoint): void {
      const { camera, stage, options } = get();

      look(zoomIn(camera, anchor ?? getViewCenter(stage, options)));
    },

    /**
     * @description
     * Step the zoom out to the previous stop, keeping the world point under a place of the stage under it
     *
     * @param anchor - The place, in CSS pixels from the stage's corner, the middle of the view unless given
     */
    zoomOut(anchor?: IPoint): void {
      const { camera, stage, options } = get();

      look(zoomOut(camera, anchor ?? getViewCenter(stage, options)));
    },

    /**
     * @description
     * Fit the camera to a rectangle of the world
     *
     * @param rect - The rectangle to show, in world units
     * @param padding - How much room is left around it, in CSS pixels, the usual one unless given
     */
    fit(rect: IRect, padding?: number): void {
      const { stage, options } = get();

      if (hasSize(stage)) {
        look(fitView(rect, stage, options, padding));
      }
    },

    /**
     * @description
     * Fit the camera to the game's screen
     */
    fitScreen(): void {
      get().fit(getScreenRect(get().screen));
    },
  };
});

// The settings are where the view options are kept. Whatever changes them there, the settings dialog, a file of settings
// or a reset, changes the ones in use.
useSettingsStore.subscribe(({ settings }) => {
  if (!isSameViewOptions(settings.view, useViewStore.getState().options)) {
    useViewStore.setState({ options: settings.view });
  }
});
