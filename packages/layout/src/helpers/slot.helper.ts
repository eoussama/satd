import type { ITextDraw } from "@satd/model";

import { encodeText } from "@satd/fonts";
import { isPreviewFont, isSpriteFont, isTextFont, MAX_TEXT_LENGTH, MAX_TEXTURES } from "@satd/model";



/**
 * @description
 * Check if the client creates a TextDraw when it is shown. It creates none for a text of 800 bytes or more.
 *
 * @param textdraw - The TextDraw
 * @returns True if the client creates it, false otherwise
 */
function isCreated(textdraw: ITextDraw): boolean {
  return encodeText(textdraw.text).bytes.length <= MAX_TEXT_LENGTH;
}

/**
 * @description
 * Find the sprites and the model previews of a screen that the client has no texture slot left for.
 * The client draws both from one table of 200 textures. A sprite takes a slot the moment the client creates it,
 * which is when a script shows it, whatever its text names. A model preview takes one once its model has been rendered,
 * which is a frame later: the client then renders the model previews that hold no slot, from the lowest id up.
 * So which of them are served depends on the order a script shows them in, which a screen does not tell.
 * The TextDraws are taken to be shown together, and the sprites in the order the game draws them:
 * every sprite is then served before any model preview, and each kind in the order the game draws it.
 * A model preview is taken to be of a model the client renders.
 * A TextDraw the client does not create, for a text of 800 bytes or more, takes no slot.
 * The client draws a TextDraw that holds no slot as text, whatever its font. See "Which kind it is"
 * in docs/rendering/properties.md and "How many" in docs/rendering/limits.md.
 *
 * @param textdraws - The TextDraws that are shown, in the order the game draws them
 * @returns The sprites and the model previews that are left without a slot, in the same order
 */
export function findSlotless(textdraws: ReadonlyArray<ITextDraw>): Array<ITextDraw> {
  const created = textdraws.filter(textdraw => !isTextFont(textdraw.font) && isCreated(textdraw));
  const sprites = created.filter(textdraw => isSpriteFont(textdraw.font));
  const previews = created.filter(textdraw => isPreviewFont(textdraw.font));
  const unserved = new Set([...sprites, ...previews].slice(MAX_TEXTURES));

  return textdraws.filter(textdraw => unserved.has(textdraw));
}
