/**
 * @description
 * The tabs of the layers panel
 */
export const ELayersTab = {

  /**
   * @description
   * The list of the TextDraws of the document
   */
  LAYERS: "layers",

  /**
   * @description
   * The list of what the game or the server would refuse, drop or distort in the document
   */
  ISSUES: "issues",
} as const;

export type TLayersTab = (typeof ELayersTab)[keyof typeof ELayersTab];
