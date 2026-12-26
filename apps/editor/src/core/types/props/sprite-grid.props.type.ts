import type { ILibraryTexture } from "@satd/game";

import type { TShared } from "../../properties/mixed.helper.ts";



/**
 * @description
 * The props of the sprite grid
 */
export interface ISpriteGridProps {

  /**
   * @description
   * What the textures have in common, which the grid is called by
   */
  title: string;

  /**
   * @description
   * The textures, at least one, each after its library
   */
  sprites: ReadonlyArray<readonly [library: string, texture: ILibraryTexture]>;

  /**
   * @description
   * The text the sprites name a texture with now, or that they differ. Its texture is marked.
   */
  text: TShared<string>;

  /**
   * @description
   * Called when a texture is picked
   *
   * @param text - The text a sprite names the texture with: its library, a colon, and the texture
   */
  onPick: (text: string) => void;

  /**
   * @description
   * Called when a texture is pressed, which can be dragged out of the picker from there. None is dragged unless given.
   *
   * @param text - The text a sprite names the texture with
   * @param press - The press
   */
  onHold?: (text: string, press: PointerEvent) => void;
}
