/**
 * @description
 * How a screen is packed into a link, which its first character says. What a form means never changes, for every link that was ever made to open:
 * another way to pack one is another form.
 */
export const ELinkForm = {
  /**
   * @description
   * Packed, for everybody who has the link
   */
  OPEN: "1",

  /**
   * @description
   * Packed and encrypted, for whoever has the password as well
   */
  LOCKED: "2",
} as const;

export type TLinkForm = (typeof ELinkForm)[keyof typeof ELinkForm];
