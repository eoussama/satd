import type { TOverrides } from "@satd/keymap";

import type { TPanel } from "../../enums/panel.enum.ts";
import type { ICanvasSettings, IEditorSettings, IHalvesSettings, IHudSettings, ISettings } from "../settings.type.ts";
import type { IViewOptions } from "../view.type.ts";



/**
 * @description
 * The state of the user's settings, and the ways to change them.
 * Every change is kept in the browser as it is made, so the editor opens the way it was left.
 */
export interface ISettingsState {

  /**
   * @description
   * The settings as they are now, which are what the browser keeps but for a value that only shows
   */
  settings: ISettings;

  /**
   * @description
   * Whether the browser keeps the settings. When it does not they last until the window is closed.
   */
  isKept: boolean;

  /**
   * @description
   * Whether the side panel is closed in this window for want of room beside the text alone, and not by the user. It is open in what the browser keeps,
   * and in every other window that has the room.
   */
  displaced: boolean;

  /**
   * @description
   * Set how wide a panel is. A width a panel cannot have is brought to the nearest one it can.
   *
   * @param panel - The panel to resize
   * @param width - The width asked for, in CSS pixels
   */
  resizePanel: (panel: TPanel, width: number) => void;

  /**
   * @description
   * Collapse a panel that is open, or open one that is collapsed, at the width it had
   *
   * @param panel - The panel to toggle
   */
  togglePanel: (panel: TPanel) => void;

  /**
   * @description
   * Close the side panel for want of room beside the text, or open it again once there is room
   *
   * @param displaced - Whether it is to give way
   */
  displaceSide: (displaced: boolean) => void;

  /**
   * @description
   * Change how the halves of the side panel share it
   *
   * @param change - What of it changes
   */
  setHalves: (change: Partial<IHalvesSettings>) => void;

  /**
   * @description
   * Keep the view options, for the editor to open with. It is the view store that changes them, and calls this as it does.
   *
   * @param options - The view options
   */
  keepViewOptions: (options: IViewOptions) => void;

  /**
   * @description
   * Change how the canvas behaves. A number outside its limits is brought to the nearest one within them.
   *
   * @param change - What of the canvas changes
   */
  setCanvas: (change: Partial<ICanvasSettings>) => void;

  /**
   * @description
   * Change what the editor looks like, what it starts new things with, what its panels show, or what it asks before doing
   *
   * @param change - What of the editor changes
   */
  setEditor: (change: Partial<IEditorSettings>) => void;

  /**
   * @description
   * Change what shows of the HUD and of SA-MP. A chat of a number of lines it cannot have is brought to the nearest one it can.
   *
   * @param change - What of it changes
   */
  setHud: (change: Partial<IHudSettings>) => void;

  /**
   * @description
   * Take the user's own shortcuts, which the keymap in force is built from at once
   *
   * @param shortcuts - The user's own shortcuts
   */
  setShortcuts: (shortcuts: TOverrides) => void;

  /**
   * @description
   * Take whole settings in place of the current ones, such as the ones read from a file
   *
   * @param settings - The settings to take
   */
  replace: (settings: ISettings) => void;

  /**
   * @description
   * Put every setting back to its default
   */
  reset: () => void;

  /**
   * @description
   * Take the settings as another window of the editor has just kept them
   */
  follow: () => void;

  /**
   * @description
   * Have the browser keep the settings as they are, in place of whatever it has
   */
  keep: () => void;
}
