import type { TNullable } from "@eoussama/core";
import type { IPicture } from "@satd/raster";

import type { IPreviewIssue } from "./source.type.ts";



/**
 * @description
 * The render of the model preview of one TextDraw
 */
export interface IRenderedPreview {

  /**
   * @description
   * The name the painting of a display list asks for the picture under: the id of the TextDraw it is rendered for
   */
  readonly name: string;

  /**
   * @description
   * The picture, or null for a model number the client never renders, which has no picture at all
   */
  readonly picture: TNullable<IPicture>;

  /**
   * @description
   * What kept the picture from being what the client renders, each with the result it has. None when nothing did.
   */
  readonly issues: ReadonlyArray<IPreviewIssue>;
}
