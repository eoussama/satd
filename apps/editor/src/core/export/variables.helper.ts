import type { TVariableShape } from "@satd/pawn";

import type { IChoice } from "../types/choice.type.ts";
import type { IPawnSettings } from "../types/export.type.ts";

import { EVariableShape } from "@satd/pawn";
import { DEFAULT_PAWN_SETTINGS } from "../consts/export.const.ts";
import { VARIABLE_CHOICES } from "../consts/pawn-options.const.ts";



/**
 * @description
 * Tell what the TextDraws are kept in with an option as it is. The names of a script are the ones they have here for as long
 * as none of them is of a script, as after an import was undone.
 *
 * @param variables - What the project is to be written with
 * @param isScripted - Whether a script has a name for one of its TextDraws
 * @returns What it is written with
 */
export function toUsedVariables(variables: TVariableShape, isScripted: boolean): TVariableShape {
  return variables === EVariableShape.SCRIPT && !isScripted ? EVariableShape.NAMED : variables;
}

/**
 * @description
 * List what the TextDraws can be kept in. The names of a script are among it only where one has any for them.
 *
 * @param isScripted - Whether a script has a name for one of the TextDraws of the project
 * @returns The choices, in the order they are offered
 */
export function listVariableChoices(isScripted: boolean): ReadonlyArray<IChoice<TVariableShape>> {
  return isScripted ? VARIABLE_CHOICES : VARIABLE_CHOICES.filter(({ value }) => value !== EVariableShape.SCRIPT);
}

/**
 * @description
 * Tell what the options of the code are once they are put back as they come. The server stays, which is what the code is for and not how it is written.
 * So do the names of a script, which an import chose.
 *
 * @param pawn - The options as they are
 * @param isScripted - Whether a script has a name for one of the TextDraws of the project
 * @returns The options as they come
 */
export function toInitialPawn(pawn: IPawnSettings, isScripted: boolean): IPawnSettings {
  const { target, variables } = pawn;

  return { ...DEFAULT_PAWN_SETTINGS, target, variables: isScripted && variables === EVariableShape.SCRIPT ? variables : DEFAULT_PAWN_SETTINGS.variables };
}
