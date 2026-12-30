import type { ReactNode } from "react";

import type { THalf } from "../../enums/half.enum.ts";



/**
 * @description
 * Props of the SideHalf component
 */
export interface ISideHalfProps {

  /**
   * @description
   * Which half it is, which tells its title and the command that collapses it
   */
  half: THalf;

  /**
   * @description
   * What stands in its header, which shows while it is collapsed as well
   */
  header: ReactNode;

  /**
   * @description
   * What stands at the end of the header, before the button that collapses it
   */
  actions?: ReactNode;

  /**
   * @description
   * What it holds under its header while it is open
   */
  children: ReactNode;
}
