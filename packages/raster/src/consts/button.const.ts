import type { TButton } from "@satd/layout";

import { EButton } from "@satd/layout";



/**
 * @description
 * The buttons the game has a picture of on PC: up, down, left and right, which it loads from models\pcbtns.txd.
 * It has none of the other ten, and draws each of them as a plain rectangle in the color of the button.
 * See "Buttons" in docs/rendering/tokens.md.
 */
export const PICTURED_BUTTONS: ReadonlySet<TButton> = new Set([EButton.UP, EButton.DOWN, EButton.LEFT, EButton.RIGHT]);
