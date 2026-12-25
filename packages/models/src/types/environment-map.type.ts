import type { TNullable } from "@eoussama/core";

import type { ITextureName } from "./texture-name.type.ts";



/**
 * @description
 * The environment map of a material, as the engine's own material effects hold it: a picture the surface reflects.
 * The game's vehicles have one on their paint and their glass.
 */
export interface IEnvironmentMap {

  /**
   * @description
   * How strong the reflection is
   */
  readonly strength: number;

  /**
   * @description
   * Whether the reflection uses the alpha of what is behind it
   */
  readonly usesFrameBufferAlpha: boolean;

  /**
   * @description
   * The picture to reflect, or null when the effect names none
   */
  readonly texture: TNullable<ITextureName>;
}
