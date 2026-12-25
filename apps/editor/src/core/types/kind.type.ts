import type { TTextDrawInit } from "@satd/model";



/**
 * @description
 * What the editor knows of a kind of TextDraw: what to call it, and what one of it starts as
 */
export interface IKindInfo {

  /**
   * @description
   * What the kind is called in a menu
   */
  readonly title: string;

  /**
   * @description
   * What a new TextDraw of the kind differs from the game's defaults by, placed at the origin of the canvas:
   * the values that make it the kind, and a size that can be seen
   */
  readonly init: Omit<TTextDrawInit, "id" | "name">;
}
