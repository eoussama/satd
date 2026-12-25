import type { TNullable } from "@eoussama/core";
import type { IColorChannels } from "@satd/model";

import type { IEnvironmentMap } from "./environment-map.type.ts";
import type { IHighlight } from "./highlight.type.ts";
import type { IReflection } from "./reflection.type.ts";
import type { ITextureName } from "./texture-name.type.ts";



/**
 * @description
 * A material of a geometry: what the triangles of one mesh are drawn with
 */
export interface IMaterial {

  /**
   * @description
   * The color of the material. It counts only where the geometry says that materials tint it,
   * and on a vehicle it also says which parts take which paint.
   */
  readonly color: IColorChannels;

  /**
   * @description
   * How much of the ambient light the surface gives back, from 0 to 1
   */
  readonly ambient: number;

  /**
   * @description
   * The specular value of the surface, which RenderWare itself does not use
   */
  readonly specular: number;

  /**
   * @description
   * How much of a directional light the surface gives back, from 0 to 1
   */
  readonly diffuse: number;

  /**
   * @description
   * The texture the material is drawn with, or null for a material that has none
   */
  readonly texture: TNullable<ITextureName>;

  /**
   * @description
   * The environment map of the material, or null for a material without one.
   * It is null as well for a material whose effect is of a kind other than an environment map.
   */
  readonly environmentMap: TNullable<IEnvironmentMap>;

  /**
   * @description
   * How the game lays the environment map on, or null for a material that does not say
   */
  readonly reflection: TNullable<IReflection>;

  /**
   * @description
   * The specular highlight the game gives the material, or null for a material that does not say
   */
  readonly highlight: TNullable<IHighlight>;
}
