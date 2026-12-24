/**
 * @description
 * The two kinds of platform a shortcut is pressed and shown on.
 * They differ in the key that mod stands for, and in how a shortcut is written for people.
 */
export const EPlatform = {
  /**
   * @description
   * macOS, iOS and iPadOS, where mod is the Command key
   */
  APPLE: 0,

  /**
   * @description
   * Windows, Linux and everything else, where mod is the Control key
   */
  OTHER: 1,
} as const;

export type TPlatform = (typeof EPlatform)[keyof typeof EPlatform];
