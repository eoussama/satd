import type { ITextDrawsProps } from "./textdraws.props.type.ts";



/**
 * @description
 * Props of a section of the properties whose rows depend on where it stands among the others
 */
export interface ITextDrawSectionProps extends ITextDrawsProps {

  /**
   * @description
   * Whether the font is picked in the section, which is what makes a TextDraw of the kind the section is about.
   * One section of those that show has it. Not unless given.
   */
  hasFont?: boolean;

  /**
   * @description
   * Whether what is selected is laid out as boxes alone, which show no letter. Not unless given.
   */
  isBox?: boolean;
}
