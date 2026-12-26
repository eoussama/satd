import type { IPawnSettings } from "../export.type.ts";



/**
 * @description
 * Props of the PawnOptions component
 */
export interface IPawnOptionsProps {

  /**
   * @description
   * How the project is written
   */
  settings: IPawnSettings;

  /**
   * @description
   * Whether something is remembered of imported code for a TextDraw that is written, which some options are about
   */
  imported: boolean;

  /**
   * @description
   * Called with the options that change
   *
   * @param change - Those options, with their new values
   */
  onChange: (change: Partial<IPawnSettings>) => void;
}
