import type { ReactNode } from "react";

import type { TCommand } from "../../enums/command.enum.ts";



/**
 * @description
 * Props of the CommandMenuItem component.
 */
export interface ICommandMenuItemProps {

  /**
   * @description
   * The id of the command the item runs
   */
  command: TCommand;

  /**
   * @description
   * The icon of the item, shown before the command's title
   */
  children: ReactNode;
}
