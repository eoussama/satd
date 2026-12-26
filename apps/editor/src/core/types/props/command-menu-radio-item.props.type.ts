import type { TCommand } from "../../enums/command.enum.ts";



/**
 * @description
 * Props of the CommandMenuRadioItem component
 */
export interface ICommandMenuRadioItemProps {

  /**
   * @description
   * The id of the command the item runs, which sets what the group of the item picks from
   */
  command: TCommand;

  /**
   * @description
   * What the command sets it to. The item is checked while the group has that value.
   */
  value: string;

  /**
   * @description
   * What the item says in place of the command's title, where the menu it is in says the rest
   */
  label?: string;
}
