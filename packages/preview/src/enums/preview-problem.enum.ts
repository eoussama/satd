/**
 * @description
 * What can keep a preview from being drawn as the client draws it. None of them stops the rendering:
 * each has a result of its own, which is what the picture then shows.
 */
export const EPreviewProblem = {
  /**
   * @description
   * The client never renders the model number: there is no picture, and the TextDraw stays in the text path
   */
  NOT_RENDERED: "not-rendered",

  /**
   * @description
   * The model has no definition, or its model file was not handed in: the picture is the background color alone
   */
  MISSING_MODEL: "missing-model",

  /**
   * @description
   * A material names a texture that none of the model's dictionaries has. The game draws such a material
   * with its color and the light alone, and so does this.
   */
  MISSING_TEXTURE: "missing-texture",

  /**
   * @description
   * An atomic names a frame or a geometry its clump does not have, or an object has no atomic to show: it is left out
   */
  MISSING_PART: "missing-part",

  /**
   * @description
   * The line of the handling file of a vehicle was not handed in: its collision sphere is not grown to hold its wheels,
   * so it may stand nearer than the client puts it, and it has no double rear wheels and no road wheels
   */
  MISSING_HANDLING: "missing-handling",

  /**
   * @description
   * The table of colors has no entry for a color number of a vehicle: the parts of that color are black,
   * which is how the game draws paint it has not replaced
   */
  MISSING_COLOR: "missing-color",

  /**
   * @description
   * The idle animation of a skin was not handed in: the skin is drawn as its vertices stand in its file,
   * which is not the pose the game stands it in
   */
  MISSING_ANIMATION: "missing-animation",
} as const;

export type TPreviewProblem = (typeof EPreviewProblem)[keyof typeof EPreviewProblem];
