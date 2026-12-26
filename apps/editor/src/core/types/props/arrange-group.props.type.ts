import type { TArrangeCommand } from "../../consts/arrange.const.ts";



/**
 * @description
 * Props of the ArrangeGroup component
 */
export interface IArrangeGroupProps {

  /**
   * @description
   * The commands of the group, each of which has a button in it
   */
  commands: ReadonlyArray<TArrangeCommand>;

  /**
   * @description
   * Whether the group takes the room there is, and shares it out among its buttons, or no more than they need. It takes it unless given.
   */
  fills?: boolean;
}
