import type { TPawnTarget } from "@satd/pawn";

import type { IChoice } from "../types/choice.type.ts";

import { t } from "@satd/language";
import { EPawnTarget } from "@satd/pawn";



/**
 * @description
 * The servers code can be written for
 */
export const TARGET_CHOICES: ReadonlyArray<IChoice<TPawnTarget>> = [
  { value: EPawnTarget.OPEN_MP, label: "open.mp", hint: t("target.colourInTheNamesTrueAndFalse") },
  { value: EPawnTarget.SAMP, label: "SA-MP", hint: t("target.colorInTheNames1And0") },
];
