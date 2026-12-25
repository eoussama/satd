/**
 * @description
 * What can keep the renderer from doing what it is asked, each named after what is wrong
 */
export const ERendererErrorCode = {
  /**
   * @description
   * No WebGL2 context was handed in. The renderer draws with nothing else.
   */
  UNSUPPORTED: "unsupported",

  /**
   * @description
   * The browser took the context away, and the renderer was not restored since
   */
  CONTEXT_LOST: "context-lost",

  /**
   * @description
   * The renderer was disposed of
   */
  DISPOSED: "disposed",

  /**
   * @description
   * A shader does not compile, or its program does not link
   */
  PROGRAM_FAILED: "program-failed",

  /**
   * @description
   * The context did not give a buffer, a texture or a framebuffer it was asked for
   */
  RESOURCE_FAILED: "resource-failed",

  /**
   * @description
   * A width or a height of a screen is not a whole number from 1 up
   */
  INVALID_SIZE: "invalid-size",

  /**
   * @description
   * A screen is larger than the context can draw to
   */
  SCREEN_TOO_LARGE: "screen-too-large",

  /**
   * @description
   * A screen was not made by this renderer, or was disposed of
   */
  UNKNOWN_SCREEN: "unknown-screen",

  /**
   * @description
   * A texture cannot be read: a side of it is not a whole number from 1 up, or it holds fewer bytes than its size takes
   */
  INVALID_TEXTURE: "invalid-texture",

  /**
   * @description
   * A texture is larger than the context can hold
   */
  TEXTURE_TOO_LARGE: "texture-too-large",

  /**
   * @description
   * The part of a screen that is to be read does not lie on the screen, or its edges are not whole pixels
   */
  INVALID_AREA: "invalid-area",
} as const;

export type TRendererErrorCode = (typeof ERendererErrorCode)[keyof typeof ERendererErrorCode];
