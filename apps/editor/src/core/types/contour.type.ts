import type { IRect } from "@satd/viewport";

import type { EContourKind, TContourKind } from "../enums/contour-kind.enum.ts";



/**
 * @description
 * A plain rectangle or a disc on the canvas, as the outline view sees it
 */
export interface IContourShape {

  /**
   * @description
   * Which of the two it is
   */
  readonly kind: TContourKind;

  /**
   * @description
   * The rectangle it takes, or that around the disc, in device pixels
   */
  readonly rect: IRect;

  /**
   * @description
   * Its color. What has another one is told apart from it by a line.
   */
  readonly color: number;

  /**
   * @description
   * What it has in common with those that are as large: how large it is in canvas units, whatever the pixels make of that
   */
  readonly size: string;
}

/**
 * @description
 * A straight line of a contour, as an edge of a rectangle: it lies inside of that
 */
export interface IContourEdge {

  /**
   * @description
   * What tells it from a part of a circle
   */
  readonly kind: typeof EContourKind.FLAT;

  /**
   * @description
   * Whether it runs across, or down otherwise
   */
  readonly isAcross: boolean;

  /**
   * @description
   * Where it is on the other axis, in device pixels, and which way the inside is from there
   */
  readonly at: number;
  readonly inward: -1 | 1;

  /**
   * @description
   * Where it starts and ends on its own axis, in device pixels
   */
  readonly from: number;
  readonly to: number;
}

/**
 * @description
 * A part of the edge of a disc, as the angles it goes between
 */
export interface IContourArc {

  /**
   * @description
   * What tells it from a straight line
   */
  readonly kind: typeof EContourKind.DISC;

  /**
   * @description
   * The rectangle around the disc, in device pixels
   */
  readonly rect: IRect;

  /**
   * @description
   * The angles it goes from and to, in radians, as a canvas counts them
   */
  readonly from: number;
  readonly to: number;
}

/**
 * @description
 * A line of a contour
 */
export type TContourLine = IContourArc | IContourEdge;
