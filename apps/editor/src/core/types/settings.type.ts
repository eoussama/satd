import type { ISize } from "@satd/viewport";

import type { TPanel } from "../enums/panel.enum.ts";
import type { IViewOptions } from "./view.type.ts";



/**
 * @description
 * How the user left a panel
 */
export interface IPanelSettings {

  /**
   * @description
   * How wide the panel is when it is open, in CSS pixels, from PANEL_MIN_WIDTH to PANEL_MAX_WIDTH
   */
  readonly width: number;

  /**
   * @description
   * Whether the panel is collapsed, which leaves its room to the stage
   */
  readonly collapsed: boolean;
}

/**
 * @description
 * The user's settings: how they left the editor, apart from any document.
 * It is one plain object that JSON can write, kept in the browser and read back when the editor opens.
 */
export interface ISettings {

  /**
   * @description
   * The version of the format the settings are in, which tells settings an older build kept from the ones this build reads
   */
  readonly version: 1;

  /**
   * @description
   * How each panel was left
   */
  readonly panels: Readonly<Record<TPanel, IPanelSettings>>;

  /**
   * @description
   * The target screen as it was left: the resolution the game's screen is laid out at, in pixels.
   * The view store holds the one in use, and keeps it here as it changes.
   */
  readonly screen: ISize;

  /**
   * @description
   * The view options as they were left. The view store holds the ones in use, and keeps them here as they change.
   */
  readonly view: IViewOptions;
}
