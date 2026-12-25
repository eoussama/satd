/**
 * @description
 * What can be wrong with a model preview that only the user's own game tells, each named after what it is.
 * They stand beside the rules of the model package, which needs no game to check them.
 */
export const EPreviewIssue = {

  /**
   * @description
   * The model shows once the user brings their game folder back
   */
  AWAY: "preview-away",

  /**
   * @description
   * The model is a custom one of the project, and shows once its files are given
   */
  LOST: "preview-lost",

  /**
   * @description
   * There is no picture of the model, or something about it is not as the user may expect
   */
  NOTED: "preview-noted",
} as const;

export type TPreviewIssue = (typeof EPreviewIssue)[keyof typeof EPreviewIssue];
