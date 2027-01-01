import type { IStageTheme } from "../types/theme.type.ts";



/**
 * @description
 * Read the colors and the font the stage is drawn with from the design tokens of the interface.
 * The tokens are the custom properties set on the root of the page, in styles/main.css.
 *
 * @returns The theme of the stage
 */
export function readStageTheme(): IStageTheme {
  const root = getComputedStyle(document.documentElement);
  const token = (name: string): string => root.getPropertyValue(name).trim();

  return {
    surround: token("--surround"),
    screen: token("--screen"),
    checkerLight: token("--checker-light"),
    checkerDark: token("--checker-dark"),
    frame: token("--input"),
    label: token("--muted-foreground"),
    outline: token("--wire"),
    name: token("--wire"),
    text: token("--wire-text"),
    outerOutline: token("--muted-foreground"),
    outerText: token("--foreground"),
    shade: token("--wire-shade"),
    grid: token("--wire-text"),
    ruler: token("--panel"),
    edge: token("--border"),
    mark: token("--foreground"),
    select: token("--select"),
    casing: token("--casing"),
    readout: token("--primary-fill"),
    onSelect: token("--primary-foreground"),
    wrong: token("--wrong"),
    guide: token("--guide"),
    onGuide: token("--guide-foreground"),
    guideline: token("--guideline"),
    font: getComputedStyle(document.body).fontFamily,
  };
}
