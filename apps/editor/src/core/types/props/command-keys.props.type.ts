import type { TCommand } from "../../enums/command.enum.ts";



/**
 * @description
 * Props of the CommandKeys component
 */
export interface ICommandKeysProps {

  /**
   * @description
   * The command whose shortcut is shown
   */
  command: TCommand;
}
