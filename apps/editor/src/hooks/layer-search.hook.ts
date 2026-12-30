import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";

import { useMemo } from "react";
import { findLayers } from "../core/layers/search.helper.ts";
import { useCustomStore } from "../state/custom.state.ts";
import { useLayersStore } from "../state/layers.state.ts";
import { useModelStore } from "../state/model.state.ts";
import { useProjectStore } from "../state/project.state.ts";



/**
 * @description
 * What is searched for in the list of layers, and what is found
 */
interface ILayerSearch {

  /**
   * @description
   * What is searched for, which is empty when nothing is
   */
  readonly search: string;

  /**
   * @description
   * The ids of the TextDraws that are found, or null when nothing is searched for
   */
  readonly found: TNullable<ReadonlySet<string>>;
}

/**
 * @description
 * Follow what is searched for in the list of layers of the project that is being edited, and what is found of it.
 * A model is found by its name, so what is found follows the names of the models too while something is searched for.
 *
 * @param textdraws - The TextDraws of the document
 * @returns What is searched for, and what is found
 */
export function useLayerSearch(textdraws: ReadonlyArray<ITextDraw>): ILayerSearch {
  const project = useProjectStore(state => state.id);
  const search = useLayersStore(state => state.searches.get(project) ?? "");
  const names = useModelStore(state => search === "" ? null : state.names);
  const find = useModelStore(state => search === "" ? null : state.find);
  const customs = useCustomStore(state => search === "" ? null : state.customs);

  // The names of the models are read from their stores where each TextDraw is looked at, so other names are another search.
  // eslint-disable-next-line react/exhaustive-deps
  return useMemo(() => ({ search, found: findLayers(textdraws, search) }), [textdraws, search, names, find, customs]);
}
