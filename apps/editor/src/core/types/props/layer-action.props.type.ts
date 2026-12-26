import type { ReactNode } from "react";



/**
 * @description
 * Props of the LayerAction component
 */
export interface ILayerActionProps {

  /**
   * @description
   * What the mark does, by which it is found in its row
   */
  action: "hide" | "hide-scope" | "issues" | "lock";

  /**
   * @description
   * What its tooltip says it does
   */
  hint: string;

  /**
   * @description
   * Whether it shows all the time, since it says something of the TextDraw, and not only while the row is pointed at
   */
  shown: boolean;

  /**
   * @description
   * Whether it shows all the time though it says nothing, fainter than one that does, and only while the row is pointed at unless given
   */
  constant?: boolean;

  /**
   * @description
   * Its icon
   */
  children: ReactNode;

  /**
   * @description
   * Called when it is clicked
   */
  onClick: () => void;
}
