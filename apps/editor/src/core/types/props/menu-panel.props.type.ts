import type { TSide } from "../../enums/side.enum.ts";
import type { IAheadKey } from "../ahead.type.ts";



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
   * What was pressed after that, which is done once the menu is there, or nothing unless given
   */
  ahead?: ReadonlyArray<IAheadKey>;

  /**
   * @description
   * Have the menu stand at a side of the window, for what it changes to be seen, or in the middle again
   *
   * @param side - Which side, or null for the middle
   */
  onAside: (side: TSide | null) => void;
}
