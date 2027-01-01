import type { TAsk } from "../../enums/ask.enum.ts";
import type { TShared } from "../../properties/mixed.helper.ts";



/**
 * @description
 * Props of the LineField component
 */
export interface ILineFieldProps {

  /**
   * @description
   * What the text is, for whoever does not see what the field stands beside
   */
  title: string;

  /**
   * @description
   * The text the field shows, or the mark that the things it edits do not share one
   */
  value: TShared<string>;

  /**
   * @description
   * What the properties are asked for to have the field take the caret from elsewhere, nothing unless given
   */
  asks?: TAsk | undefined;

  /**
   * @description
   * Called with the text as it is typed
   *
   * @param text - What the field holds
   * @param stay - What tells all that is typed in one stay in the field, which is one step, from every other
   */
  onType: (text: string, stay: string) => void;
}
