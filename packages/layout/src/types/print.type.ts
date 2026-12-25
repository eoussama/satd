import type { TPrintKind } from "../enums/index.ts";
import type { IPlacedButton } from "./placed-button.type.ts";
import type { IPlacedGlyph } from "./placed-glyph.type.ts";



/**
 * @description
 * One print of a line: the line itself, or one of the shifted copies the game prints before it.
 * It is what the game writes as one entry of the buffer it holds text back in.
 */
export interface IPrint {

  /**
   * @description
   * Whether it is the line itself, the copy that makes its shadow, or one of the copies that make its outline
   */
  readonly kind: TPrintKind;

  /**
   * @description
   * The line it prints, counted from 0 at the top
   */
  readonly line: number;

  /**
   * @description
   * Where its pen starts, in pixels from the left of the screen
   */
  readonly x: number;

  /**
   * @description
   * Where its top is, in pixels from the top of the screen
   */
  readonly y: number;

  /**
   * @description
   * The glyphs it draws, from left to right. A blank draws none, and neither does a glyph whose pen is off the screen.
   * A print of the text of a sprite or of a model preview without a texture slot has none: its glyphs have no width.
   */
  readonly glyphs: ReadonlyArray<IPlacedGlyph>;

  /**
   * @description
   * The buttons it draws, from left to right. A copy draws none.
   * The game draws a button the moment it reaches it, and the glyphs later.
   * Each button tells how many of the glyphs stand before it.
   */
  readonly buttons: ReadonlyArray<IPlacedButton>;

  /**
   * @description
   * Whether the game empties its font buffer right before it writes this print there.
   * Every print written before it, of this TextDraw and of the ones before it, is drawn at that moment.
   */
  readonly emptiesBuffer: boolean;
}
