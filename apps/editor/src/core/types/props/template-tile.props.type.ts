import type { ITemplate } from "@satd/template";



/**
 * @description
 * The props of the tile of a template
 */
export interface ITemplateTileProps {

  /**
   * @description
   * The template
   */
  readonly template: ITemplate;

  /**
   * @description
   * Called as it is clicked
   */
  readonly onPick: () => void;
}
