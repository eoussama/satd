/**
 * @description
 * The two halves of the side panel, which share its height
 */
export const EHalf = {

  /**
   * @description
   * The upper one, which shows the properties of what is selected
   */
  PROPERTIES: "properties",

  /**
   * @description
   * The lower one, which lists the TextDraws of the document and what is wrong with them
   */
  LAYERS: "layers",
} as const;

export type THalf = (typeof EHalf)[keyof typeof EHalf];
