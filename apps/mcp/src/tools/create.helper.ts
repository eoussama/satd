import type * as z from "zod/v4";

import type { ITool } from "../types/index.ts";



/**
 * @description
 * Describe a tool, with what it is given typed by what it says it takes
 *
 * @param tool - The tool
 * @returns The very same
 */
export function createTool<TInput extends z.ZodObject>(tool: ITool<TInput>): ITool<TInput> {
  return tool;
}
