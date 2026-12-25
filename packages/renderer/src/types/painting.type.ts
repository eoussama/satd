import type { TNullable } from "@eoussama/core";
import type { IRectangle, TRun } from "@satd/layout";
import type { TColor } from "@satd/model";

import type { IFrame } from "./frame.type.ts";
import type { IScreenTarget } from "./screen.type.ts";
import type { ITexture } from "./texture.type.ts";



/**
 * @description
 * A run of a display list as it was written into the buffers of a block, with all that its quads were worked out from.
 * While none of that changes its quads are the ones to paint, whatever else of the list does.
 */
export interface IWrittenRun {

  /**
   * @description
   * The run, or the command
   */
  readonly run: TRun;

  /**
   * @description
   * The texture its quads read, null for a flat color, or undefined when none is held under the name it uses,
   * and nothing of it was written
   */
  readonly texture: TNullable<ITexture> | undefined;

  /**
   * @description
   * How its quads read the texture and are blended, which hangs on what was painted before it. See getRunMode.
   */
  readonly mode: number;

  /**
   * @description
   * The pixels its quads cover between them, or null when they cover none
   */
  readonly area: TNullable<IRectangle>;

  /**
   * @description
   * The texture unit its quads read from, in the draw call they are drawn in
   */
  readonly unit: number;

  /**
   * @description
   * Its first quad in the buffers of the block
   */
  readonly first: number;

  /**
   * @description
   * How many quads it has
   */
  readonly count: number;
}

/**
 * @description
 * What the graphics card holds of a block
 */
export interface IBlockStore {

  /**
   * @description
   * Its quads
   */
  readonly buffer: WebGLBuffer;

  /**
   * @description
   * How many bytes the graphics card has room for there
   */
  bytes: number;

  /**
   * @description
   * How the program that paints reads the quads, and the corners they are drawn from
   */
  readonly array: WebGLVertexArrayObject;

  /**
   * @description
   * The quad it reads as the first
   */
  pointed: number;
}

/**
 * @description
 * Some of the runs of a display list that follow one another, with their quads in buffers of their own.
 * A list is painted from many blocks. So a change of a few runs costs what the blocks cost that they are in,
 * and a run that is added or taken out moves the quads of its own block and no others.
 */
export interface IBlock {

  /**
   * @description
   * The runs, in the order they are painted
   */
  runs: ReadonlyArray<IWrittenRun>;

  /**
   * @description
   * Their quads, and the draw calls they are drawn in
   */
  frame: IFrame;

  /**
   * @description
   * How many quads they have
   */
  quads: number;

  /**
   * @description
   * How many draw calls they take
   */
  batches: number;

  /**
   * @description
   * The first of the quads the graphics card does not have as they are now. It is the end of them, or past it, when there is none.
   */
  staleFrom: number;

  /**
   * @description
   * The end of the quads the graphics card does not have as they are now: the quad after the last of them
   */
  staleTo: number;

  /**
   * @description
   * What the graphics card holds of the block, or null before it was handed anything
   */
  store: TNullable<IBlockStore>;
}

/**
 * @description
 * What a screen was painted from the last time, which the next time goes by
 */
export interface IPainting {

  /**
   * @description
   * The blocks of the display list, in the order they are painted
   */
  blocks: ReadonlyArray<IBlock>;

  /**
   * @description
   * The runs of the display list, one after the other
   */
  runs: ReadonlyArray<TRun>;

  /**
   * @description
   * What it was painted into, or null when the picture there is not the one of the blocks
   */
  target: TNullable<IScreenTarget>;

  /**
   * @description
   * The color the screen started from
   */
  clear: TColor;
}

/**
 * @description
 * What became of a painting that was brought up to another display list
 */
export interface IPaintingChange {

  /**
   * @description
   * The parts of the screen that hold every pixel that may be another one: those of each quad that was written,
   * taken out, or painted in another order than before. There are none when nothing changed,
   * and it is null when so much did that nobody looked, and the whole screen is to be painted.
   */
  readonly areas: TNullable<ReadonlyArray<IRectangle>>;

  /**
   * @description
   * The blocks that are no longer a part of the painting
   */
  readonly dropped: ReadonlyArray<IBlock>;

  /**
   * @description
   * Buffers that hold nothing anybody needs, for the next change to write into
   */
  readonly spare: IFrame;
}
