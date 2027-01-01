import type { ReactNode } from "react";

import type { TCommand } from "../../enums/command.enum.ts";



/**
 * @description
 * Props of the CommandMenuItem component
 */
export interface ICommandMenuItemProps {

  /**
   * @description
   * The id of the command the item runs
   */
  command: TCommand;

  /**
   * @description
   * What the item says in place of the command's title, where the menu already says part of it:
   * in a menu called New, the command New box is the item Box
   */
  label?: string | undefined;

  /**
   * @description
   * The icon of the item, shown before the command's title
   */
  children: ReactNode;
}
