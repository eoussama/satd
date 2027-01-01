import type { ISearchDraftProps } from "../types/props/search-draft.props.type.ts";

import { t } from "@satd/language";



/**
 * @description
 * The search of the model picker, which is the same field while the picker is on its way
 */
export const MODEL_SEARCH: Pick<ISearchDraftProps, "label" | "placeholder"> = { label: t("picker.searchModels"), placeholder: t("picker.searchByNameOrNumber") };

/**
 * @description
 * The search of the prefab picker, which is the same field while the picker is on its way
 */
export const PREFAB_SEARCH: Pick<ISearchDraftProps, "label" | "placeholder"> = { label: t("picker.searchPrefabs"), placeholder: t("picker.searchByName") };

/**
 * @description
 * The search of the sprite picker, which is the same field while the picker is on its way
 */
export const SPRITE_SEARCH: Pick<ISearchDraftProps, "label" | "placeholder"> = { label: t("picker.searchSprites"), placeholder: t("picker.searchLibrariesAndTextures") };
