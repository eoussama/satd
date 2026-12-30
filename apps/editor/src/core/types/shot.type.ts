import type { TNullable } from "@eoussama/core";
import type { IHudPicture } from "@satd/hud";
import type { IDisplayList } from "@satd/layout";
import type { IDocument, TColor } from "@satd/model";
import type { IPicture, ISkip } from "@satd/raster";
import type { IRect, ISize } from "@satd/viewport";

import type { TBackground } from "../enums/background.enum.ts";
import type { ITextureBundle } from "./game.type.ts";



/**
 * @description
 * What lies behind the TextDraws of a picture of the game's screen, as it is handed to what paints it
 */
export interface IShotBackdrop {

  /**
   * @description
   * What the screen shows
   */
  readonly kind: TBackground;

  /**
   * @description
   * The color the screen is filled with when it shows black or one color. It is solid.
   */
  readonly color: TColor;

  /**
   * @description
   * The two shades of the squares when it shows a checkerboard, the one at the top left corner first. They are solid.
   */
  readonly squares: readonly [first: TColor, second: TColor];

  /**
   * @description
   * The picture when it shows one, or null when there is none
   */
  readonly image: TNullable<ImageBitmap>;

  /**
   * @description
   * Whether the picture covers the screen with its middle, cut where the screen has another shape, or is stretched over all of it
   */
  readonly isCover: boolean;
}

/**
 * @description
 * What a picture of the game's screen is painted from. It is plain data, which crosses from the page to the worker as it is.
 */
export interface IShotRequest {

  /**
   * @description
   * What the game paints for the TextDraws on the screen, in order
   */
  readonly list: IDisplayList;

  /**
   * @description
   * The screen they are laid out on, in pixels
   */
  readonly screen: ISize;

  /**
   * @description
   * The part of the screen the picture is of, in whole pixels, all of it on the screen
   */
  readonly crop: IRect;

  /**
   * @description
   * The textures of the user's game the list needs
   */
  readonly textures: Pick<ITextureBundle, "buttons" | "sheets" | "sprites">;

  /**
   * @description
   * The picture of each model preview that has one, under the id of its TextDraw
   */
  readonly previews: ReadonlyArray<readonly [id: string, picture: IPicture]>;

  /**
   * @description
   * What lies behind the TextDraws, or null for a picture that is see-through where nothing is drawn
   */
  readonly backdrop: TNullable<IShotBackdrop>;

  /**
   * @description
   * What the picture has of the HUD of the game, which lies under the TextDraws
   */
  readonly under: ReadonlyArray<IHudPicture>;

  /**
   * @description
   * What the picture has of what SA-MP shows, which lies over the TextDraws
   */
  readonly over: ReadonlyArray<IHudPicture>;
}

/**
 * @description
 * A picture of the game's screen as it was painted
 */
export interface IPaintedShot {

  /**
   * @description
   * The picture, as the bytes of a PNG file
   */
  readonly png: Uint8Array<ArrayBuffer>;

  /**
   * @description
   * What the game would paint and the picture does not have, for want of a texture
   */
  readonly skipped: ReadonlyArray<ISkip>;
}

/**
 * @description
 * What the worker that paints a picture sends back: the picture, or why there is none
 */
export type TShotReply = { readonly painted: IPaintedShot } | { readonly failure: string };

/**
 * @description
 * A picture of the game's screen, ready to leave the editor
 */
export interface IShot {

  /**
   * @description
   * The PNG file
   */
  readonly file: Blob;

  /**
   * @description
   * How large the picture is, in pixels
   */
  readonly size: ISize;

  /**
   * @description
   * What a player would see and the picture does not have as they would, in plain words. It is empty for a picture that is exact.
   */
  readonly notes: ReadonlyArray<string>;
}

/**
 * @description
 * What a picture of the game's screen is asked for with
 */
export interface IShotInit {

  /**
   * @description
   * How many times larger than the canvas of 640 by 448 units the screen is, or null for the target screen of the project
   */
  readonly scale: TNullable<number>;

  /**
   * @description
   * Whether the picture has what the project shows behind the TextDraws
   */
  readonly background: boolean;

  /**
   * @description
   * Whether the picture has what shows of the HUD of the game and of SA-MP
   */
  readonly hud: boolean;

  /**
   * @description
   * The ids of the TextDraws the picture is of the bounds of, or null for the whole screen
   */
  readonly around: TNullable<ReadonlyArray<string>>;

  /**
   * @description
   * What is painted in place of the document that is being edited, all of which shows
   */
  readonly document?: IDocument;
}

/**
 * @description
 * A picture of the game's screen as the dialog that exports it shows it
 */
export interface IShotView {

  /**
   * @description
   * The picture that was painted last, or null while there is none
   */
  readonly shot: TNullable<IShot>;

  /**
   * @description
   * Where the page finds the picture, to show it, or null while there is none
   */
  readonly url: TNullable<string>;

  /**
   * @description
   * Why there is no picture, in plain words, or null when nothing went wrong
   */
  readonly failure: TNullable<string>;

  /**
   * @description
   * Whether a picture is being painted, in place of the last one
   */
  readonly painting: boolean;
}
