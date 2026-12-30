import type { ISearchDraftProps } from "../types/props/search-draft.props.type.ts";



/**
 * @description
 * The search of the model picker, which is the same field while the picker is on its way
 */
export const MODEL_SEARCH: Pick<ISearchDraftProps, "label" | "placeholder"> = { label: "Search models", placeholder: "Search by name or number" };

/**
 * @description
 * The search of the prefab picker, which is the same field while the picker is on its way
 */
export const PREFAB_SEARCH: Pick<ISearchDraftProps, "label" | "placeholder"> = { label: "Search prefabs", placeholder: "Search by name" };

/**
 * @description
 * The search of the sprite picker, which is the same field while the picker is on its way
 */
export const SPRITE_SEARCH: Pick<ISearchDraftProps, "label" | "placeholder"> = { label: "Search sprites", placeholder: "Search libraries and textures" };
