import type { TColor } from "@satd/model";
import type { ITemplate } from "@satd/template";



/**
 * @description
 * The props of the picture of a template
 */
export interface ITemplatePictureProps {

  /**
   * @description
   * The template
   */
  readonly template: ITemplate;

  /**
   * @description
   * The color it has, which is one of its own
   */
  readonly color: TColor;

  /**
   * @description
   * What the picture shows, for whoever does not see it. One without it says nothing, as beside the name of the template.
   */
  readonly label?: string;

  /**
   * @description
   * Whether it is no small one, and wants the whole of what lies behind
   */
  readonly isLarge?: boolean;
}
