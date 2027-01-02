import type { ITool } from "../types/index.ts";

import * as z from "zod/v4";



/**
 * @description
 * Describe a tool, with what it is given typed by what it says it takes. Some AI apps give an empty text for all they have nothing to give for,
 * which is not given to the tool either where it can do without.
 *
 * @param tool - The tool
 * @returns The tool
 */
export function createTool<TInput extends z.ZodObject>(tool: ITool<TInput>): ITool<TInput> {
  const isOptional = (key: string): boolean => tool.input.shape[key] instanceof z.ZodOptional;

  return {
    ...tool,
    run: async (given, game) => tool.run(Object.fromEntries(Object.entries(given).filter(([key, value]) => value !== "" || !isOptional(key))) as z.infer<TInput>, game),
  };
}
