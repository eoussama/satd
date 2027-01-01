import type { TNullable } from "@eoussama/core";
import type { ICopy, IDocument, IPalette, ITextDraw } from "@satd/model";

import type { IPrefab } from "./prefab.type.ts";



/**
 * @description
 * How places are scaled on one axis: what is at one place goes to another, and what is beside it goes as many times as far from there
 */
export interface IAxisStretch {

  /**
   * @description
   * The place, in canvas units
   */
  readonly from: number;

  /**
   * @description
   * Where it goes, in canvas units
   */
  readonly to: number;

  /**
   * @description
   * How many times as far everything else is from there then
   */
  readonly factor: number;
}

/**
 * @description
 * How places are scaled on both axes. An axis nothing is scaled on is null.
 */
export interface IStretch {

  /**
   * @description
   * Across the screen
   */
  readonly x: TNullable<IAxisStretch>;

  /**
   * @description
   * Down the screen
   */
  readonly y: TNullable<IAxisStretch>;
}

/**
 * @description
 * Scales TextDraws as if they were one picture. The game does not scale all of what it draws, so whoever knows how it is drawn does it better
 * than the numbers alone say.
 *
 * @param textdraws - The TextDraws
 * @param stretch - How they are scaled
 * @returns The TextDraws, in the same order
 */
export type TScaler = (textdraws: ReadonlyArray<ITextDraw>, stretch: Readonly<Record<"x" | "y", IAxisStretch>>) => ReadonlyArray<ITextDraw>;

/**
 * @description
 * What a TextDraw or a group goes by in a document
 */
export interface IIdentity {

  /**
   * @description
   * Its id
   */
  readonly id: string;

  /**
   * @description
   * Its name
   */
  readonly name: string;
}

/**
 * @description
 * What a document has to say to what comes into it
 */
export interface IFollowing {

  /**
   * @description
   * Gives a new TextDraw a name and an id that are free in the document, and keeps them from the next one
   *
   * @param name - What it is called in the prefab
   * @returns What it goes by
   */
  readonly nameTextDraw: (name: string) => IIdentity;

  /**
   * @description
   * Gives a new group a name and an id that are free in the document, and keeps them from the next one
   *
   * @param name - What it is called in the prefab
   * @returns What it goes by
   */
  readonly nameGroup: (name: string) => IIdentity;

  /**
   * @description
   * Scales the TextDraws of the prefab to those of a copy that is larger or smaller. The numbers alone are scaled unless it is given.
   */
  readonly scale?: TScaler;

  /**
   * @description
   * The palettes that go before those of the prefab where something that comes in follows one the document does not have.
   * They come from the prefab alone unless they are given.
   */
  readonly palettes?: ReadonlyArray<IPalette>;

  /**
   * @description
   * Gives names and ids in the document of a prefab, for the parts that something ready-made in it has more of in a copy than in the prefab itself,
   * as round corners that are only on the copy. The copy knows them by these, so the same document is to give the same ones each time.
   * They are the names of the parts with a number behind those that are taken unless it is given.
   *
   * @param document - The document of the prefab
   * @returns What it has to say
   */
  readonly nameWithin?: (document: IDocument) => Pick<IFollowing, "nameGroup" | "nameTextDraw">;

  /**
   * @description
   * Finds a prefab by its id, for a copy of one that is in another: what is ready-made in there stays round as well where that is larger.
   * It is stretched with the rest where nobody knows the prefab, as where this is not given.
   */
  readonly toPrefab?: (id: string) => IPrefab | undefined;
}

/**
 * @description
 * What is asked for as a document is brought to the rules of what is made after something
 */
export interface ISettling {

  /**
   * @description
   * Tells what a document has to say to what comes into it. It is asked for where something does, and not before.
   *
   * @param document - The document
   * @returns What it has to say, which takes note of each name it gives
   */
  readonly toFollowing: (document: IDocument) => IFollowing;

  /**
   * @description
   * Finds the prefab a copy is as
   *
   * @param copy - What the copy says of itself
   * @param id - The id of its group
   * @returns The prefab, or null where nobody knows it, and for a copy that is not as it is now and so cannot be held against it
   */
  readonly toPrefab: (copy: ICopy, id: string) => TNullable<IPrefab>;

  /**
   * @description
   * Tells of a part something was, as the copy says it, whether the prefab has one by that. Every one is taken to be in it unless it is given.
   *
   * @param copy - What the copy says of itself
   * @param part - The part
   * @returns True if it has, or nobody knows, false otherwise
   */
  readonly isPart?: (copy: ICopy, part: string) => boolean;

  /**
   * @description
   * Tells whether a copy can be one in the document, which none can of the prefab the document is that of. It is a plain group otherwise. Every one can unless it is given.
   *
   * @param copy - What the copy says of itself
   * @returns True if it can, false otherwise
   */
  readonly isStanding?: (copy: ICopy) => boolean;

  /**
   * @description
   * Tells of a TextDraw, by its id, whether it is to stay as it is as something ready-made is set to something else. None is unless it is given.
   *
   * @param id - The id
   * @returns True if it is, false otherwise
   */
  readonly isLocked?: (id: string) => boolean;
}
