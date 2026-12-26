import type { TSide } from "../../enums/side.enum.ts";



/**
 * @description
 * Props of the MenuPanel component
 */
export interface IMenuPanelProps {

  /**
   * @description
   * What was typed before the menu was there to take it
   */
  start: string;

  /**
   * @description
   * Have the menu stand at a side of the window, for what it changes to be seen, or in the middle again
   *
   * @param side - Which side, or null for the middle
   */
  onAside: (side: TSide | null) => void;
}
