import type { TNullable } from "@eoussama/core";
import type { THandle } from "@satd/snap";
import type { IPoint, IRect } from "@satd/viewport";

import type { TDragKind } from "../enums/drag-kind.enum.ts";
import type { IGuides } from "./move.type.ts";



/**
 * @description
 * The rectangle a drag on nothing draws, and what it would select
 */
export interface IMarquee {

  /**
   * @description
   * The rectangle, in world units
   */
  readonly rect: IRect;

  /**
   * @description
   * The ids of the TextDraws that are selected once the drag ends as it is now
   */
  readonly ids: ReadonlyArray<string>;

  /**
   * @description
   * The ids of the groups that are selected as one then, whose TextDraws are among those
   */
  readonly groups: ReadonlyArray<string>;
}

/**
 * @description
 * What a drag on the canvas shows while it goes on
 */
export interface IDragView {

  /**
   * @description
   * What the drag does
   */
  readonly kind: TDragKind;

  /**
   * @description
   * The rectangle it draws, or null for a drag that draws none
   */
  readonly marquee: TNullable<IMarquee>;

  /**
   * @description
   * What it caught on, or null when it caught on nothing
   */
  readonly guides: TNullable<IGuides>;

  /**
   * @description
   * The numbers it changes, in a few words, or an empty text while it has nothing to say
   */
  readonly readout: string;
}

/**
 * @description
 * The keys that change what a drag on the canvas does while they are held
 */
export interface IDragKeys {

  /**
   * @description
   * Shift: a move keeps to one axis, a resize keeps the ratio, a marquee adds to what is selected, what is drawn is a square
   */
  readonly shift: boolean;

  /**
   * @description
   * Alt: a move drags a copy, a resize keeps the middle where it is, a marquee selects what it encloses, what is drawn grows from its middle
   */
  readonly alt: boolean;

  /**
   * @description
   * Control, or Command: nothing catches on anything
   */
  readonly mod: boolean;
}

/**
 * @description
 * What a tool that draws does with what comes next, each in a few words
 */
export interface IDrawHint {

  /**
   * @description
   * What a drag does
   */
  readonly drag: string;

  /**
   * @description
   * What a click does
   */
  readonly click: string;

  /**
   * @description
   * What the key does that puts one in the middle, or null while no key does
   */
  readonly key: TNullable<string>;
}

/**
 * @description
 * A drag on the canvas that has begun
 */
export interface IToolDrag {

  /**
   * @description
   * The cursor the stage shows for as long as it goes on, as CSS names it
   */
  readonly cursor: (keys: IDragKeys) => string;

  /**
   * @description
   * Take the drag to where the pointer is now
   *
   * @param point - Where the pointer is, in world units
   * @param keys - The keys that are held
   */
  readonly move: (point: IPoint, keys: IDragKeys) => void;

  /**
   * @description
   * End the drag and keep what it did
   */
  readonly end: () => void;

  /**
   * @description
   * End the drag and leave everything as it was before it
   */
  readonly cancel: () => void;
}

/**
 * @description
 * A handle where it shows on the stage
 */
export interface IPlacedHandle extends IPoint {

  /**
   * @description
   * The handle
   */
  readonly handle: THandle;

  /**
   * @description
   * Whether the side it is on is too short for it to be drawn between the handles of the corners.
   * It is taken by the edge itself then, between those two.
   */
  readonly crowded: boolean;
}
