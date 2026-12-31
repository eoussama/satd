import type { TNullable } from "@eoussama/core";
import type { TPieceKind } from "@satd/model";
import type { THandle } from "@satd/snap";
import type { IPoint, IRect } from "@satd/viewport";

import type { TDragKind } from "../enums/drag-kind.enum.ts";
import type { TStageTool } from "../enums/stage-tool.enum.ts";
import type { EToolKind, TToolKind } from "../enums/tool-kind.enum.ts";
import type { IGuides } from "./move.type.ts";



/**
 * @description
 * What can be taken up from the toolbox in place of what selects: what draws or puts something on the canvas, and what does something else there
 */
export type TTool = TStageTool | TToolKind;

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
   * The ids of the TextDraws that are selected once the drag ends as it is now, which are those that were where it selects nothing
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
 * What shows how far what is selected is from what is pointed at, while Alt is held
 */
export interface IDistances {

  /**
   * @description
   * The rectangle around all that is selected and shows, in world units
   */
  readonly from: IRect;

  /**
   * @description
   * The rectangle of what is pointed at, or of the game's screen where that is nothing, or what is selected itself
   */
  readonly to: IRect;

  /**
   * @description
   * Whether it is measured to the game's screen, which has a frame of its own
   */
  readonly isToScreen: boolean;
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

  /**
   * @description
   * What the key does that picks what is drawn, or null for a kind nothing is picked for, and while no key does
   */
  readonly pick: TNullable<string>;
}

/**
 * @description
 * What the status bar and a screen reader say of a tool that draws nothing
 */
export interface IStageToolHint {

  /**
   * @description
   * What a click does, in a few words
   */
  readonly click: string;

  /**
   * @description
   * What else there is to do with it
   */
  readonly more: string;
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

/**
 * @description
 * The kinds of tool whose thing is picked before it is drawn or put on the canvas
 */
export type TPickedKind = typeof EToolKind.PREFAB | typeof EToolKind.PREVIEW | typeof EToolKind.SPRITE;

/**
 * @description
 * What was picked last for the tools that draw something picked, or null for each nothing was picked for yet, which draws what one of its kind starts with
 */
export interface IPicked {

  /**
   * @description
   * What a sprite names its texture with: the library, a colon, and the texture
   */
  readonly sprite: TNullable<string>;

  /**
   * @description
   * The number of a model
   */
  readonly preview: TNullable<number>;

  /**
   * @description
   * The id of a prefab
   */
  readonly prefab: TNullable<string>;

  /**
   * @description
   * What it is that comes ready-made, which is put there in place of a prefab for as long as no other one is picked
   */
  readonly piece: TNullable<TPieceKind>;
}

/**
 * @description
 * What is carried from the toolbox, or out of a picker, to be let go of on the canvas
 */
export interface ICarried {

  /**
   * @description
   * What it becomes there: a TextDraw of a kind, something ready-made, or a copy of a prefab
   */
  readonly kind: TToolKind;

  /**
   * @description
   * What it is called, such as Box, or the name of a model or a prefab
   */
  readonly name: string;

  /**
   * @description
   * What it shows, which counts as picked once it is let go of there, or null for what was picked last
   */
  readonly picked: TNullable<Partial<IPicked>>;
}
