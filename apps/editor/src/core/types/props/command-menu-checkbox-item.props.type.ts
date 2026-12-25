import type { TCommand } from "../../enums/command.enum.ts";



/**
 * @description
 * Props of the CommandMenuCheckboxItem component
 */
export interface ICommandMenuCheckboxItemProps {

  /**
   * @description
   * The id of the command the item runs, which is one that toggles something
   */
  command: TCommand;
}
