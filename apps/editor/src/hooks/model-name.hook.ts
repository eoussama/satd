import type { TNullable } from "@eoussama/core";

import { getModelName } from "../core/model/name.helper.ts";
import { useCustomStore } from "../state/custom.state.ts";
import { useModelStore } from "../state/model.state.ts";



/**
 * @description
 * Tell what a model is called, and follow it: the names of the user's game are known a moment after what shows one,
 * and a custom model can be given a file of another name. What uses it renders again only when the name of its own model changes.
 *
 * @param model - The model number, as the game reads it or as the TextDraw holds it
 * @returns Its name, or null while nothing names it
 */
export function useModelName(model: number): TNullable<string> {
  const named = useModelStore(() => getModelName(model));
  const custom = useCustomStore(() => getModelName(model));

  return custom ?? named;
}
