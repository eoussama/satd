import type { TButton } from "@satd/layout";

import { EButton } from "@satd/layout";



/**
 * @description
 * The texture each button has its picture in, for the four buttons the game has a picture of on PC.
 * The game takes the textures of these names from the dictionary of models\pcbtns.txd as it starts its font code.
 * The other ten buttons a token can draw have no picture, and the game draws each as a plain square.
 * See "Buttons" in docs/rendering/tokens.md.
 */
export const BUTTON_TEXTURES: ReadonlyMap<TButton, string> = new Map([
  [EButton.UP, "up"],
  [EButton.DOWN, "down"],
  [EButton.LEFT, "left"],
  [EButton.RIGHT, "right"],
]);
