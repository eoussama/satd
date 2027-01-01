import type { TNullable } from "@eoussama/core";
import type { IFontData } from "@satd/fonts";
import type { ICopy, INamedColor, ITextDraw, TColor, TPieceKind } from "@satd/model";
import type { IPrefab, THandChange } from "@satd/prefab";
import type { ISize } from "@satd/viewport";

import type { IBackground } from "./background.type.ts";
import type { ICustomEntry } from "./custom.type.ts";



/**
 * @description
 * A prefab as this browser knows it: what a copy follows, the custom models that are in it, which come along to a project it is put into,
 * and what the original is looked at with, which no copy follows
 */
export interface IKnownPrefab extends IPrefab {

  /**
   * @description
   * The custom models of the prefab, each with the names and the hashes of its two files
   */
  readonly customs: ReadonlyArray<ICustomEntry>;

  /**
   * @description
   * The target screen of the original, in pixels, or null for one that does not say, which is then laid out at the one a new project has
   */
  readonly screen: TNullable<ISize>;

  /**
   * @description
   * What the game's screen shows behind the original, or null for one that does not say, which is then shown over black
   */
  readonly background: TNullable<IBackground>;

  /**
   * @description
   * The color what a player points at takes on the original, or null for one that does not say, which then has the one a new project has
   */
  readonly hoverColor: TNullable<TColor>;

  /**
   * @description
   * Which color of a palette of the original that color follows, or null where it follows none
   */
  readonly hoverNamed: TNullable<INamedColor>;

  /**
   * @description
   * The ids of the TextDraws of the original that are hidden in the editor. In a copy each is shown.
   */
  readonly hidden: ReadonlyArray<string>;

  /**
   * @description
   * The ids of the TextDraws of the original that are locked in the editor. In a copy each is free.
   */
  readonly locked: ReadonlyArray<string>;
}

/**
 * @description
 * What the tool for prefabs puts on the canvas: something that comes ready-made, by what it is, or a prefab of the user's own
 */
export type TPut = IKnownPrefab | TPieceKind;

/**
 * @description
 * A copy of a prefab that is meant by what is selected
 */
export interface IMeantCopy {

  /**
   * @description
   * The id of its group
   */
  readonly id: string;

  /**
   * @description
   * What its group is called
   */
  readonly name: string;

  /**
   * @description
   * What the group says of the prefab
   */
  readonly copy: ICopy;

  /**
   * @description
   * The prefab
   */
  readonly prefab: IKnownPrefab;

  /**
   * @description
   * Whether the prefab has something it has not, or the other way around, beside what is its own. Which version it is of does not tell.
   */
  readonly isUnlike: boolean;

  /**
   * @description
   * The parts of the prefab that are meant, by the ids they have there, or null when all of the copy is
   */
  readonly parts: TNullable<ReadonlySet<string>>;
}

/**
 * @description
 * What of a copy of a prefab says a text the copy can be given another for
 */
export interface ICopyText {

  /**
   * @description
   * The copy
   */
  readonly meant: IMeantCopy;

  /**
   * @description
   * The TextDraw that says it
   */
  readonly textdraw: ITextDraw;

  /**
   * @description
   * The id of the setting of the prefab it takes
   */
  readonly setting: string;
}

/**
 * @description
 * Something that was changed on a copy of a prefab, in words
 */
export interface ICopyDifference {

  /**
   * @description
   * What tells it from the others of the copy
   */
  readonly key: string;

  /**
   * @description
   * What it was changed on, such as the name of a TextDraw, or an empty text for the copy as a whole
   */
  readonly subject: string;

  /**
   * @description
   * What was changed about that, such as Color
   */
  readonly what: string;

  /**
   * @description
   * The change
   */
  readonly change: THandChange;
}

/**
 * @description
 * What copies are laid out by that are larger or smaller than their prefab
 */
export interface ILaidBy {

  /**
   * @description
   * The widths of the glyphs in force
   */
  readonly data: IFontData;

  /**
   * @description
   * The target screen, in pixels
   */
  readonly screen: ISize;
}
