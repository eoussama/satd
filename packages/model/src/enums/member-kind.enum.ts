/**
 * @description
 * What can stand in a document, or in a group of it
 */
export const EMemberKind = {
  GROUP: "group",
  TEXTDRAW: "textdraw",
} as const;

export type TMemberKind = (typeof EMemberKind)[keyof typeof EMemberKind];
