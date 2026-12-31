import type { TPawnTarget } from "@satd/pawn";

import type { IChoice } from "../types/choice.type.ts";

import { EPawnTarget } from "@satd/pawn";



/**
 * @description
 * The servers code can be written for
 */
export const TARGET_CHOICES: ReadonlyArray<IChoice<TPawnTarget>> = [
  { value: EPawnTarget.OPEN_MP, label: "open.mp", hint: "Colour in the names, true and false, and fonts and alignments by name." },
  { value: EPawnTarget.SAMP, label: "SA-MP", hint: "Color in the names, 1 and 0, and fonts and alignments by number." },
];
