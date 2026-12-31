import type { IPieceShape, ITextDraw, IVector2 } from "@satd/model";



/**
 * @description
 * How the letters of something ready-made look, which says where they have to start for their middle to be where it belongs
 */
export type TPieceLetters = Pick<ITextDraw, "font" | "letterSize">;

/**
 * @description
 * How something ready-made is made, in one version
 */
export interface IRecipe {

  /**
   * @description
   * Makes its TextDraws, in the order they are drawn. Each has the part it is as its id and as its name.
   */
  readonly lay: (shape: IPieceShape, letters?: Partial<TPieceLetters>) => ReadonlyArray<ITextDraw>;

  /**
   * @description
   * Gives the frame it takes of the one it is given, which is another one only for what cannot be of every shape
   */
  readonly fit: (shape: Pick<IPieceShape, "kind" | "place" | "screen" | "size">) => Readonly<Record<"place" | "size", IVector2>>;
}
