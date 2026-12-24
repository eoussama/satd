/**
 * @description
 * Who a TextDraw is made for, which decides the functions a script makes it with.
 * A global one is made once for the server, a per-player one once for each player.
 */
export const EScope = {
  GLOBAL: 0,
  PLAYER: 1,
} as const;

export type TScope = (typeof EScope)[keyof typeof EScope];
