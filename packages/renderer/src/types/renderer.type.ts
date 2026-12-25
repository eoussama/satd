import type { TNullable } from "@eoussama/core";

import type { IFrame } from "./frame.type.ts";
import type { ILimits } from "./limits.type.ts";
import type { IResources } from "./resources.type.ts";
import type { IScreen } from "./screen.type.ts";
import type { ITextureTable } from "./texture.type.ts";



/**
 * @description
 * A renderer: everything that is kept to draw with one WebGL2 context.
 * It is made by createRenderer and handed to every function that draws. Nothing else is kept anywhere.
 * It takes the context for its own: what it sets on the context it sets again each time it draws,
 * and whatever else draws with the same context has to do the same.
 */
export interface IRenderer {

  /**
   * @description
   * The context it draws with
   */
  readonly gl: WebGL2RenderingContext;

  /**
   * @description
   * How large the context lets a texture and a screen be
   */
  readonly limits: ILimits;

  /**
   * @description
   * Buffers to spare, which the quads of a block are written into that changes, while the ones it had are copied from
   */
  spare: IFrame;

  /**
   * @description
   * Eight numbers that are written over for each screen that is shown: where the first device pixel reads
   * the screen across it and down it, before the graphics card is told
   */
  readonly places: Float32Array<ArrayBuffer>;

  /**
   * @description
   * The textures the graphics card holds, each under the name the commands of a display list use for it
   */
  readonly textures: ITextureTable;

  /**
   * @description
   * The screens it has made and not disposed of
   */
  readonly screens: Set<IScreen>;

  /**
   * @description
   * What it keeps on the graphics card. It is null from when the context is found lost until the renderer
   * is restored, and once the renderer is disposed of.
   */
  resources: TNullable<IResources>;

  /**
   * @description
   * Whether it was disposed of. Nothing can be drawn with it after that.
   */
  isDisposed: boolean;
}
