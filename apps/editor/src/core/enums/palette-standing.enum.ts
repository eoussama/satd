/**
 * @description
 * How a palette of a project stands to those of the browser: it is as the browser has it, the browser has other colors under it, or the browser does not have it
 */
export const EPaletteStanding = {
  SHARED: "shared",
  OTHER: "other",
  ALONE: "alone",
} as const;

export type TPaletteStanding = (typeof EPaletteStanding)[keyof typeof EPaletteStanding];
