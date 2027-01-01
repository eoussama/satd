import type { ITourStep } from "../types/tour.type.ts";



/**
 * @description
 * What stands for the shortcut in what a step says of it
 */
export const TOUR_KEYS = "{keys}";

/**
 * @description
 * The steps of the tour, in their order: what makes something, what changes it, what goes with it, what comes of it, and what finds everything.
 * Each points at the parts of the editor that have its target in `data-tour`, which Tour.test.tsx holds the editor to.
 */
export const TOUR_STEPS: readonly [ITourStep, ...ReadonlyArray<ITourStep>] = [
  {
    target: "tools",
    side: "inline-end",
    title: "Put something on the screen",
    text: "Pick a tool and draw with it on the game's screen, or drag it there.",
  },
  {
    target: "panel",
    side: "inline-start",
    title: "Change what is selected",
    text: "Its text, its place and its colors are in this panel. The layers are under them.",
    otherwise: {
      target: "panel-button",
      text: "Its text, its place and its colors are in the panel this button shows, with the layers under them.",
    },
  },
  {
    target: "extras",
    side: "bottom",
    title: "See what goes with it",
    text: "HUD shows the map, the chat and the rest a player has on the screen. Code shows the screen as text and as Pawn code, and both change as you work.",
  },
  {
    target: "outcome",
    side: "bottom",
    title: "Try it, then take it along",
    text: "Preview shows the screen as a player sees it. Export copies the Pawn code for your server.",
  },
  {
    target: "search",
    side: "bottom",
    title: "Find anything",
    text: "Type what you want to do or what you are looking for.",
    keys: `${TOUR_KEYS} opens it from anywhere.`,
  },
];
