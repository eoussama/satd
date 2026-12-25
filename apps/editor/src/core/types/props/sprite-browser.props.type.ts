import type { ILibraryFile } from "@satd/game";

import type { TShared } from "../../properties/mixed.helper.ts";



/**
 * @description
 * The props of the sprite browser
 */
export interface ISpriteBrowserProps {

  /**
   * @description
   * The sprite libraries the user's game has, in the order they are listed
   */
  libraries: ReadonlyArray<ILibraryFile>;

  /**
   * @description
   * The text the sprites name a texture with now, or that they differ. Its library is the one shown first,
   * and its texture is marked.
   */
  text: TShared<string>;

  /**
   * @description
   * Called when a texture is picked
   *
   * @param text - The text a sprite names the texture with: its library, a colon, and the texture
   */
  onPick: (text: string) => void;
}
