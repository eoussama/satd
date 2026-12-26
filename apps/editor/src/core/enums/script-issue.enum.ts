/**
 * @description
 * What there is to say of a TextDraw that was imported from a script, named after what it is
 */
export const EScriptIssue = {

  /**
   * @description
   * The script computes something of the TextDraw. The editor shows another value in its place, and an export writes back what the script had.
   */
  COMPUTED: "script-computed",
} as const;

export type TScriptIssue = (typeof EScriptIssue)[keyof typeof EScriptIssue];
