import type { TNullable } from "@eoussama/core";
import type { INamedColor, TColor } from "@satd/model";
import type { ICamera, IPoint, IRect, ISize } from "@satd/viewport";

import type { TViewOption } from "../../enums/view-option.enum.ts";
import type { IBackground } from "../background.type.ts";
import type { IViewOptions } from "../view.type.ts";



/**
 * @description
 * The state of the view: how the document is looked at, apart from what it holds, and the ways to change that.
 * The stage is for the session. The camera and the target screen are the project's, and are saved with it.
 * The view options are kept in the settings as they change, so the editor opens with them as they were left.
 */
export interface IViewState {

  /**
   * @description
   * The camera the document is looked at from: the world point at the top left corner of the stage, and the zoom.
   * It is the camera of the project being edited, and is saved with it.
   */
  camera: ICamera;

  /**
   * @description
   * Where the stage is in the window and how large it is, in CSS pixels. It has no size until the stage is first measured
   * with any room. From then on it is the stage as it last had room: a window too small to leave it any does not empty it.
   */
  stage: IRect;

  /**
   * @description
   * The target screen: the resolution the game's screen is laid out at, in pixels.
   * A unit of the world is one of its pixels, and the game's screen lies in the world from the origin, as large as it.
   * It is the screen of the project being edited, and is saved with it. A new project starts with the one the settings have.
   */
  screen: ISize;

  /**
   * @description
   * What the game's screen shows behind the TextDraws: black, a color, a checkerboard or a picture of the user's own.
   * It is the project's, and is saved with it. A new project starts over black.
   */
  background: IBackground;

  /**
   * @description
   * The color what a player points at takes while a script has them select, alpha included. A TextDraw has none of its own:
   * a script gives one color for all of them each time it calls SelectTextDraw (docs/scripting.md, "Selection").
   * It is the project's, and is saved with it.
   */
  hoverColor: TColor;

  /**
   * @description
   * Which color of a palette that follows, or null where it follows none. It is in no step of the history, as the color itself.
   */
  hoverNamed: TNullable<INamedColor>;

  /**
   * @description
   * The view options: whether the grid and the rulers are shown, whether things snap, and how large the grid is
   */
  options: IViewOptions;

  /**
   * @description
   * Whether the camera was put where it is: by a fit, or by a project that brought its own.
   * A camera nobody placed is fitted to the game's screen when the stage is first measured.
   */
  placed: boolean;

  /**
   * @description
   * Whether the hand tool is on, with which a drag pans the canvas in place of anything else it would do
   */
  hand: boolean;

  /**
   * @description
   * Whether the browser gave the stage WebGL2, which the game view is painted with. It is taken to have
   * until the stage finds out otherwise, and without it the stage shows the document in outline.
   */
  webgl: boolean;

  /**
   * @description
   * Whether the game view paints when it is the view to show. It does not while the browser has taken its graphics context
   * away, or while the screen is larger than the graphics card holds, and the stage shows the document in outline meanwhile.
   */
  painting: boolean;

  /**
   * @description
   * Take where the stage is and how large it is, as measured.
   * The first time it has a size, the camera is fitted to the game's screen, unless a project brought its own.
   * After that the world stays where it is in the window: when a panel opens or is resized,
   * the stage shows more or less of it and nothing slides along with the edge.
   * A stage measured with no room is not taken, so the view is as it was when the room comes back.
   *
   * @param stage - Where the stage is in the window and how large it is, in CSS pixels
   */
  resizeStage: (stage: IRect) => void;

  /**
   * @description
   * Know of no stage anymore, as the page that begins a project shows in its place. The next one is measured anew,
   * and a camera that was fitted to the one that went is fitted to that.
   */
  leaveStage: () => void;

  /**
   * @description
   * Set the target screen, at the nearest size a screen can have, and fit the camera to the game's screen at its new size
   *
   * @param screen - The size of the screen, in pixels
   */
  setScreen: (screen: ISize) => void;

  /**
   * @description
   * Take the target screen, the camera, the background and the hover color of a project that was opened, in place of the ones in use.
   * A project without a camera, as a new one is, has the camera fitted to its screen:
   * at once when the stage has a size, and when it is first measured otherwise.
   *
   * @param screen - The size of the screen of the project, in pixels
   * @param camera - The camera the project was left with, or null when it has none
   * @param background - What the screen of the project shows behind the TextDraws, black unless given
   * @param hoverColor - The color what a player points at takes in the project, the one a new project has unless given
   * @param hoverNamed - Which color of a palette that follows, none unless given
   */
  restore: (screen: ISize, camera: TNullable<ICamera>, background?: IBackground, hoverColor?: TColor, hoverNamed?: TNullable<INamedColor>) => void;

  /**
   * @description
   * Set what the game's screen shows behind the TextDraws. What it already shows tells no listener.
   *
   * @param background - What the screen shows, and the color it keeps for when it shows one
   */
  setBackground: (background: IBackground) => void;

  /**
   * @description
   * Set the color what a player points at takes
   *
   * @param color - The color, alpha included
   * @param named - Which color of a palette it follows, none unless given
   */
  setHoverColor: (color: TColor, named?: TNullable<INamedColor>) => void;

  /**
   * @description
   * Turn a view option on when it is off, and off when it is on
   *
   * @param option - The option to toggle
   */
  toggleOption: (option: TViewOption) => void;

  /**
   * @description
   * Set how far apart the lines of the grid are, at the nearest size a grid can have
   *
   * @param size - The size of a cell of the grid, in canvas units
   */
  setGridSize: (size: number) => void;

  /**
   * @description
   * Turn the hand tool on when it is off, and off when it is on
   */
  toggleHand: () => void;

  /**
   * @description
   * Take whether the browser gave the stage WebGL2. What it already was tells no listener.
   *
   * @param works - Whether the stage can paint with WebGL2
   */
  setWebgl: (works: boolean) => void;

  /**
   * @description
   * Take whether the game view paints when it is the view to show. What it already was tells no listener.
   *
   * @param paints - Whether it does
   */
  setPainting: (paints: boolean) => void;

  /**
   * @description
   * Move what the stage shows by a distance on the screen, as dragging the canvas by hand does
   *
   * @param distance - How far what is shown moves, in CSS pixels
   */
  panBy: (distance: IPoint) => void;

  /**
   * @description
   * Multiply the zoom by a factor, keeping the world point under a place of the stage under it, as far as the limits of the zoom
   *
   * @param factor - What the zoom is multiplied by: above 1 zooms in, below 1 zooms out
   * @param anchor - The place that keeps showing the same world point, such as the cursor, in CSS pixels from the stage's corner
   */
  zoomBy: (factor: number, anchor: IPoint) => void;

  /**
   * @description
   * Set the zoom, around the middle of the view, within the limits of the zoom
   *
   * @param zoom - The zoom to set, where 1 is 100%
   */
  zoomTo: (zoom: number) => void;

  /**
   * @description
   * Step the zoom in to the next stop, keeping the world point under a place of the stage under it
   *
   * @param anchor - The place, in CSS pixels from the stage's corner, the middle of the view unless given
   */
  zoomIn: (anchor?: IPoint) => void;

  /**
   * @description
   * Step the zoom out to the previous stop, keeping the world point under a place of the stage under it
   *
   * @param anchor - The place, in CSS pixels from the stage's corner, the middle of the view unless given
   */
  zoomOut: (anchor?: IPoint) => void;

  /**
   * @description
   * Fit the camera to a rectangle of the world: show it whole and as large as it goes, in the middle of the view.
   * Nothing happens while the stage has no size.
   *
   * @param rect - The rectangle to show, in world units
   * @param padding - How much room is left around it, in CSS pixels, the usual one unless given
   */
  fit: (rect: IRect, padding?: number) => void;

  /**
   * @description
   * Fit the camera to the game's screen. Nothing happens while the stage has no size.
   */
  fitScreen: () => void;
}
