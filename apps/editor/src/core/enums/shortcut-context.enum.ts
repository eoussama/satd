/**
 * @description
 * What a shortcut can go by beside its keys: where one of these holds, a command that is bound to it has the keys before any other
 */
export const EShortcutContext = {

  /**
   * @description
   * A group is selected as one, whatever is selected beside it
   */
  GROUPS: "groups",

  /**
   * @description
   * Something that is selected stands in a group
   */
  INSIDE: "inside",
} as const;

export type TShortcutContext = (typeof EShortcutContext)[keyof typeof EShortcutContext];
