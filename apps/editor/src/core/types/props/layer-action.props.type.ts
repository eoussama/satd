import type { ReactNode } from "react";

import type { TCommand } from "../../enums/command.enum.ts";



/**
 * @description
 * Props of the LayerAction component
 */
export interface ILayerActionProps {

  /**
   * @description
   * What the mark does, by which it is found in its row
   */
  action: "fold" | "hide" | "hide-scope" | "issues" | "lock";

  /**
   * @description
   * What its tooltip says it does
   */
  hint: string;

  /**
   * @description
   * The command that does the same to what is selected, whose shortcut the tooltip says as well. None unless given.
   */
  command?: TCommand;

  /**
   * @description
   * Whether it says something of the TextDraw, as a closed lock does, and stands out from the ones that only say what they would do
   */
  shown: boolean;

  /**
   * @description
   * Whether what it says is true of some of what is in the group of the row and not of the rest, which a dot beside its icon tells. It is not unless given.
   */
  partial?: boolean;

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
