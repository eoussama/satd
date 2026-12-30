import type { ReactNode, Ref } from "react";



/**
 * @description
 * Props of the PanelPart component
 */
export interface IPanelPartProps {

  /**
   * @description
   * What the part is called
   */
  title: string;

  /**
   * @description
   * What tells it from the other parts of the editor, which F6 goes through
   */
  area: string;

  /**
   * @description
   * What stands in its header in place of the title, such as the tabs of a part that has several.
   * The title is its heading all the same, for whoever does not see it.
   */
  header: ReactNode;

  /**
   * @description
   * What stands at the end of the header, such as its buttons
   */
  actions?: ReactNode;

  /**
   * @description
   * The line between it and the part over it, by which the two share the panel
   */
  line?: ReactNode;

  /**
   * @description
   * The edge of the panel, by which that is resized
   */
  edge?: ReactNode;

  /**
   * @description
   * The ref for what holds its content under the header
   */
  contentRef?: Ref<HTMLDivElement>;

  /**
   * @description
   * What it holds under its header, or null while it is collapsed to that
   */
  children: ReactNode;
}
