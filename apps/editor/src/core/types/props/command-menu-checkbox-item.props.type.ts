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

  /**
   * @description
   * What the item says in place of the command's title, where a check says already that it is toggled
   */
  label?: string;
}
