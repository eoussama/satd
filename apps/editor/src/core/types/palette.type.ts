import type { TNullable } from "@eoussama/core";
import type { IDocument, INamedColor, IPalette } from "@satd/model";

import type { PALETTES_PART } from "../consts/part.const.ts";
import type { TPaletteStanding } from "../enums/palette-standing.enum.ts";



/**
 * @description
 * What became of a palette
 */
export interface IPaletteChange {

  /**
   * @description
   * What it was, or null for one that was not there
   */
  readonly before: TNullable<IPalette>;

  /**
   * @description
   * What it is, or null for one that is gone
   */
  readonly after: TNullable<IPalette>;

  /**
   * @description
   * How many of the palettes of the browser stand before it, so that one that comes back stands where it did
   */
  readonly index: number;
}

/**
 * @description
 * One step on the palettes of the browser, and on what follows them in the project that is on
 */
export interface IPaletteStep {

  /**
   * @description
   * What the browser is to have under each id: a palette, or null for one that is to go. A project that has a palette of the browser as it is goes along.
   * It is nothing unless given, as for what is done to a palette of the project alone.
   */
  readonly palettes?: ReadonlyMap<string, TNullable<IPalette>>;

  /**
   * @description
   * Changes the document of the project in the same step, as to have something follow a color that is new. Nothing else changes in it unless given.
   *
   * @param document - The document, with its palettes as they were
   * @returns The document, in which something can follow a palette it does not have yet
   */
  readonly update?: (document: IDocument) => IDocument;

  /**
   * @description
   * What the step is called, which is by what becomes of the palettes unless given
   */
  readonly label?: string;

  /**
   * @description
   * What tells the changes that are one step, as for the store of the document. Each is a step of its own unless given.
   */
  readonly mergeKey?: TNullable<string>;
}

/**
 * @description
 * A palette that is changed little by little, as while one of its colors is dragged in a picker. All of it is one step.
 */
export interface IPaletteDrag {

  /**
   * @description
   * Show the palette as it is by now. What follows it on the canvas goes along.
   *
   * @param make - Makes the palette out of the one there was as the drag began
   */
  readonly move: (make: TPaletteMaker) => void;

  /**
   * @description
   * End it, and keep what it changed, for every tab and window to follow, or take it back
   *
   * @param isKept - Whether it is kept
   */
  readonly end: (isKept: boolean) => void;
}

/**
 * @description
 * A change of a palette. A palette is never changed in place: returning the very one it was given changes nothing, and null has it go.
 *
 * @param palette - The palette to change
 * @returns The changed palette
 */
export type TPaletteMaker = (palette: IPalette) => TNullable<IPalette>;

/**
 * @description
 * A palette as the project that is on has it, or the browser where the project does not use it
 */
export interface IListedPalette {

  /**
   * @description
   * The palette
   */
  readonly palette: IPalette;

  /**
   * @description
   * How it stands to the palettes of the browser
   */
  readonly standing: TPaletteStanding;

  /**
   * @description
   * Whether the project has it
   */
  readonly isUsed: boolean;
}

/**
 * @description
 * What the field of a color has to do with palettes, where the color can follow one of them
 */
export interface IColorFollowing {

  /**
   * @description
   * What the color follows. It is null for one that is free, and where the field is of several that do not all follow the same.
   */
  readonly named: TNullable<INamedColor>;

  /**
   * @description
   * Have the color follow one of a palette, or let go of the one it follows and keep the color, as one step
   *
   * @param named - What it is to follow, or null for nothing
   * @param label - What the step is called, which is as any change of the color unless given
   */
  readonly follow: (named: TNullable<INamedColor>, label?: string) => void;

  /**
   * @description
   * Have the color follow one that is only being made, in the very step that makes it
   *
   * @param named - What it is to follow
   * @param make - Makes the color in its palette. It is handed what the step does to the document besides, where the color is in there.
   */
  readonly followNew: (named: INamedColor, make: (update?: IPaletteStep["update"]) => void) => void;
}

/**
 * @description
 * A color of a palette that was only just made, for the name that is typed over the one it was given to be of the same step
 */
export interface IFreshColor {

  /**
   * @description
   * The id of the palette
   */
  readonly palette: string;

  /**
   * @description
   * The id of the color in it
   */
  readonly color: string;

  /**
   * @description
   * What tells the step that made it
   */
  readonly mergeKey: string;
}

/**
 * @description
 * What changes palettes, which is loaded once the editor shows
 */
export type TPalettesPart = NonNullable<ReturnType<(typeof PALETTES_PART)["get"]>>;
