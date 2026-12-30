import type { TShared } from "../../properties/mixed.helper.ts";
import type { ITypedAhead } from "../ahead.type.ts";
import type { ISpriteShelf } from "../sprite.type.ts";



/**
 * @description
 * The props of the sprite browser
 */
export interface ISpriteBrowserProps {

  /**
   * @description
   * What there is to pick from, in the order it is listed. The list has to stay the same one for as long as it offers the same.
   */
  shelves: ReadonlyArray<ISpriteShelf>;

  /**
   * @description
   * The text the sprites name a texture with now, or that they differ. Its shelf is the one shown first,
   * and its texture is marked.
   */
  text: TShared<string>;

  /**
   * @description
   * What was typed in the search before the browser was loaded, which it goes on with. Nothing was unless given.
   */
  ahead?: ITypedAhead;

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
