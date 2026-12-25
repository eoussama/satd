import type { ISize } from "@satd/viewport";

import type { IScreenGroup } from "../types/screen.type.ts";



/**
 * @description
 * The screen the game's screen is laid out at until the user picks another, in pixels
 */
export const DEFAULT_SCREEN: ISize = { width: 1920, height: 1080 };

/**
 * @description
 * The smallest screen the user can ask for, in pixels: smaller than any the game runs at, and still a screen
 */
export const SCREEN_MIN: ISize = { width: 320, height: 200 };

/**
 * @description
 * The largest screen the user can ask for, in pixels: 8K
 */
export const SCREEN_MAX: ISize = { width: 7680, height: 4320 };

/**
 * @description
 * The screens the editor offers, grouped by shape from the narrowest to the widest.
 * They are the resolutions players commonly run the game at. Any other size is asked for as a custom one.
 */
export const SCREEN_GROUPS: ReadonlyArray<IScreenGroup> = [
  {
    shape: "4:3",
    screens: [
      { width: 640, height: 480 },
      { width: 800, height: 600 },
      { width: 1024, height: 768 },
    ],
  },
  {
    shape: "16:10",
    screens: [
      { width: 1280, height: 800 },
      { width: 1440, height: 900 },
      { width: 1680, height: 1050 },
      { width: 1920, height: 1200 },
    ],
  },
  {
    shape: "16:9",
    screens: [
      { width: 1280, height: 720 },
      { width: 1366, height: 768 },
      { width: 1920, height: 1080 },
      { width: 2560, height: 1440 },
      { width: 3840, height: 2160 },
    ],
  },
  {
    shape: "21:9",
    screens: [
      { width: 2560, height: 1080 },
      { width: 3440, height: 1440 },
    ],
  },
];

/**
 * @description
 * The shapes of screen people have a name for, each with its width over its height.
 * What is sold as 21:9 is a little wider than that, 64:27 or 43:18, so its ratio here is the one between them.
 */
export const SCREEN_SHAPES: ReadonlyArray<readonly [name: string, ratio: number]> = [
  ["5:4", 5 / 4],
  ["4:3", 4 / 3],
  ["10:7", 10 / 7],
  ["3:2", 3 / 2],
  ["16:10", 16 / 10],
  ["5:3", 5 / 3],
  ["16:9", 16 / 9],
  ["21:9", 2.38],
  ["32:9", 32 / 9],
];

/**
 * @description
 * How far the ratio of a screen can be from the ratio of a named shape and still be called by its name, as a part of it.
 * 1366 by 768 is 16:9 to everyone, and is a hair wider.
 */
export const SCREEN_SHAPE_TOLERANCE = 0.01;
