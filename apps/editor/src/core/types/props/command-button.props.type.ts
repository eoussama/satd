import type { ReactNode } from "react";

import type { TCommand } from "../../enums/command.enum.ts";
import type { TSide } from "../../enums/side.enum.ts";



/**
 * @description
 * Props of the CommandButton component.
 */
export interface ICommandButtonProps {

  /**
   * @description
   * The id of the command the button runs
   */
  command: TCommand;

  /**
   * @description
   * The icon of the button. The command's title is its name, so the icon says nothing by itself.
   */
  children: ReactNode;

  /**
   * @description
   * Whether the button is the smaller one, for the header of a panel, rather than the one of the top bar
   */
  small?: boolean;

  /**
   * @description
   * The side of the button its tooltip is aligned to, for a button near the edge of the window.
   * The tooltip is centered under the button unless given.
   */
  align?: TSide;
}
