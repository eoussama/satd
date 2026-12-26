import type { IGuide } from "@satd/snap";



/**
 * @description
 * A guide as a project is saved with it: which way it runs and where it is, in canvas units.
 * What tells it from the others is made anew each time the project is read.
 */
export type TSavedGuide = Pick<IGuide, "axis" | "position">;
