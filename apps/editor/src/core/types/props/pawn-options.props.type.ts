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
   * Whether a script has a name for one of the TextDraws of the document, which it can be written under again
   */
  scripted: boolean;

  /**
   * @description
   * Whether the document has a group, whose name can be written over what is in it
   */
  grouped: boolean;

  /**
   * @description
   * Whether a TextDraw of the document follows a color of a palette, which can be written by its name
   */
  painted: boolean;

  /**
   * @description
   * Called with the options that change
   *
   * @param change - Those options, with their new values
   */
  onChange: (change: Partial<IPawnSettings>) => void;
}
