import type { TCommand } from "../../enums/command.enum.ts";



/**
 * @description
 * Props of the CommandTextButton component
 */
export interface ICommandTextButtonProps {

  /**
   * @description
   * The command the button runs, whose title it says
   */
  command: TCommand;

  /**
   * @description
   * What the tooltip says it does
   */
  hint: string;
}
