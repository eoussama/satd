import type { IFontData } from "@satd/fonts";
import type { IHudWeapon, THudPart } from "@satd/hud";
import type { ITextures } from "@satd/raster";
import type { IRect } from "@satd/viewport";

import type { TCommand } from "../enums/command.enum.ts";



/**
 * @description
 * A part of what the game and SA-MP show over a screen, as the editor offers it
 */
export interface IHudOffer {

  /**
   * @description
   * The part
   */
  readonly part: THudPart;

  /**
   * @description
   * What it is called where there is room
   */
  readonly title: string;

  /**
   * @description
   * What it is called beside a switch, in a word
   */
  readonly label: string;

  /**
   * @description
   * What else people call it, for the command menu
   */
  readonly words: string;

  /**
   * @description
   * The command that shows and hides it, which says whether it shows
   */
  readonly command: TCommand;
}

/**
 * @description
 * Parts that are shown by the same program, under its name
 */
export interface IHudGroup {

  /**
   * @description
   * What shows them: the game, or SA-MP
   */
  readonly name: string;

  /**
   * @description
   * The parts, in the order they are offered
   */
  readonly offers: ReadonlyArray<IHudOffer>;
}

/**
 * @description
 * A part of what the game and SA-MP show, as the stage draws it: a picture that lies over the game's screen, pixel on pixel
 */
export interface IHudImage {

  /**
   * @description
   * The part it is of
   */
  readonly part: THudPart;

  /**
   * @description
   * Whether it lies over every TextDraw, as what SA-MP shows does, or under all of them, as what the game shows does
   */
  readonly isOver: boolean;

  /**
   * @description
   * Where it is on the game's screen, in whole pixels
   */
  readonly rect: IRect;

  /**
   * @description
   * The picture, as a canvas draws it
   */
  readonly image: CanvasImageSource;
}

/**
 * @description
 * What the parts are painted with: the letters and the pictures of the user's game, or what stands in for those that are not known
 */
export interface IHudKit {

  /**
   * @description
   * The widths of the glyphs
   */
  readonly data: IFontData;

  /**
   * @description
   * The font sheets and the pictures
   */
  readonly textures: ITextures;

  /**
   * @description
   * The weapon in hand: one the kit has the picture of
   */
  readonly weapon: IHudWeapon;
}
