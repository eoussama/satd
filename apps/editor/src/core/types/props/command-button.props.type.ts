import type { ReactNode } from "react";

import type { TCommand } from "../../enums/command.enum.ts";
import type { TSide } from "../../enums/side.enum.ts";



/**
 * @description
 * Props of the CommandButton component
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
   * Whether the button is the smaller one, for the header of a panel and the bar over the stage, rather than the one of the top bar
   */
  small?: boolean;

  /**
   * @description
   * Whether the command picks a tool. The button of a tool is filled with the accent while its tool is on,
   * which says at a glance what the pointer does, where the button of any other toggle only lights up.
   */
  tool?: boolean;

  /**
   * @description
   * The side of the button its tooltip is aligned to, for a button near the edge of the window.
   * The tooltip is centered under the button unless given.
   */
  align?: TSide;

  /**
   * @description
   * Whether it shows that what its command toggles is on, which it does unless told not to.
   * A button that is only there while that is on, as the one that closes a panel is, has nothing to show, and neither has one that opens a dialog.
   */
  toggles?: boolean;
}
