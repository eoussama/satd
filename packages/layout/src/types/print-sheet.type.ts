import type { TFontSheet } from "@satd/fonts";
import type { TPreviewFont, TSpriteFont } from "@satd/model";



/**
 * @description
 * What the game's font code tells one text from another by. Its font buffer holds text of one of them at a time.
 * For a font that draws text it is the sheet the glyphs are cut from: fonts 0 and 2 share one, fonts 1 and 3 the other.
 * A sprite or a model preview that holds no texture slot is printed as text in its own font, 4 or 5,
 * which the game has no sheet for. The font itself stands for one then: the game keeps the text of each
 * of the two fonts apart from the text of the other, and from the text of both sheets.
 */
export type TPrintSheet = TFontSheet | TSpriteFont | TPreviewFont;
