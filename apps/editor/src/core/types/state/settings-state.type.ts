import type { TPanel } from "../../enums/panel.enum.ts";
import type { ISettings } from "../settings.type.ts";



/**
 * @description
 * The state of the user's settings, and the ways to change them.
 * Every change is kept in the browser as it is made, so the editor opens the way it was left.
 */
export interface ISettingsState {

  /**
   * @description
   * The settings as they are now, which are what the browser keeps
   */
  settings: ISettings;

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
}
