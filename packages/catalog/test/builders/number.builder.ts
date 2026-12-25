import type { ICatalogModel } from "../../src/types/catalog-model.type.ts";



/**
 * @description
 * List the whole numbers from one to another, both included
 *
 * @param from - The first
 * @param to - The last
 * @param except - The ones to leave out
 * @returns The numbers, in order
 */
export function range(from: number, to: number, except: ReadonlyArray<number> = []): Array<number> {
  return Array.from({ length: to - from + 1 }, (_, index) => from + index).filter(id => !except.includes(id));
}

/**
 * @description
 * Give the numbers of models
 *
 * @param models - The models
 * @returns Their numbers, in the same order
 */
export function idsOf(models: ReadonlyArray<ICatalogModel>): Array<number> {
  return models.map(model => model.id);
}
