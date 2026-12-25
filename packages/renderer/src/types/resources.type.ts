import type { TNullable } from "@eoussama/core";



/**
 * @description
 * Where the program that shows a screen on the canvas takes what it is told
 */
export interface IViewUniforms {

  /**
   * @description
   * The device pixels that are drawn: left, top, right and bottom, from the top left corner of the canvas
   */
  readonly bounds: TNullable<WebGLUniformLocation>;

  /**
   * @description
   * The size of the canvas, in device pixels
   */
  readonly canvas: TNullable<WebGLUniformLocation>;

  /**
   * @description
   * The first device pixel that is drawn, across and down
   */
  readonly first: TNullable<WebGLUniformLocation>;

  /**
   * @description
   * The device pixel the checkerboard starts at, across and down
   */
  readonly anchor: TNullable<WebGLUniformLocation>;

  /**
   * @description
   * Where the first device pixel reads the screen across it, and how far further each next one reads
   */
  readonly across: TNullable<WebGLUniformLocation>;

  /**
   * @description
   * The same down the screen
   */
  readonly down: TNullable<WebGLUniformLocation>;

  /**
   * @description
   * How many device pixels a pixel of the screen takes, across and down
   */
  readonly scale: TNullable<WebGLUniformLocation>;

  /**
   * @description
   * The color of the light squares of the checkerboard
   */
  readonly light: TNullable<WebGLUniformLocation>;

  /**
   * @description
   * The color of its dark squares
   */
  readonly dark: TNullable<WebGLUniformLocation>;

  /**
   * @description
   * The side of a square of the checkerboard, in device pixels
   */
  readonly square: TNullable<WebGLUniformLocation>;

  /**
   * @description
   * The color of the pixel grid
   */
  readonly grid: TNullable<WebGLUniformLocation>;
}

/**
 * @description
 * What the renderer keeps on the graphics card besides textures and screens.
 * All of it is gone when the browser takes the context away, and is made again when the renderer is restored.
 */
export interface IResources {

  /**
   * @description
   * The program that paints a display list on a screen
   */
  readonly paintProgram: WebGLProgram;

  /**
   * @description
   * Where that program takes the size of the screen
   */
  readonly paintSize: TNullable<WebGLUniformLocation>;

  /**
   * @description
   * The program that shows a screen on the canvas
   */
  readonly viewProgram: WebGLProgram;

  /**
   * @description
   * Where that program takes what it is told
   */
  readonly viewUniforms: IViewUniforms;

  /**
   * @description
   * The four corners every quad is drawn from
   */
  readonly corners: WebGLBuffer;

  /**
   * @description
   * The quads of the frame that is being painted
   */
  readonly quads: WebGLBuffer;

  /**
   * @description
   * How many bytes of quads the graphics card has room for. It is given more when a frame takes more.
   */
  quadBytes: number;

  /**
   * @description
   * How the program that paints a screen reads the two buffers
   */
  readonly paintArray: WebGLVertexArrayObject;

  /**
   * @description
   * How the program that shows a screen reads the corners
   */
  readonly viewArray: WebGLVertexArrayObject;

  /**
   * @description
   * A texture of one texel that holds nothing, bound to the texture units a draw call does not read
   */
  readonly blank: WebGLTexture;
}
