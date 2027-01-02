import type { ITool } from "../types/index.ts";

import * as z from "zod/v4";



/**
 * @description
 * Describe a tool, with what it is given typed by what it says it takes. Some AI apps give an empty text for all they have nothing to give for,
 * which is not given to the tool either where it can do without, and is what it is by itself where the tool says that.
 *
 * @param tool - The tool
 * @returns The tool
 */
export function createTool<TInput extends z.ZodObject>(tool: ITool<TInput>): ITool<TInput> {
  const read = ([key, value]: [string, unknown]): ReadonlyArray<readonly [string, unknown]> => {
    const field = tool.input.shape[key];

    return value !== "" || !(field instanceof z.ZodOptional || field instanceof z.ZodDefault) ? [[key, value]] : field instanceof z.ZodDefault ? [[key, field.parse(undefined)]] : [];
  };

  return { ...tool, run: async (given, game) => tool.run(Object.fromEntries(Object.entries(given).flatMap(read)) as z.infer<TInput>, game) };
}
