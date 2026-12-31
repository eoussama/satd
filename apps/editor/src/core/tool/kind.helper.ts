import type { TNullable } from "@eoussama/core";

import type { TToolKind } from "../enums/tool-kind.enum.ts";
import type { TTool } from "../types/tool.type.ts";

import { EStageTool } from "../enums/stage-tool.enum.ts";



/**
 * @description
 * Check if a tool that is taken up draws or puts something on the canvas, which is what a drag, a click and Enter do with it then.
 * The others take the presses there for something else.
 *
 * @param tool - The tool, or null while none is taken up
 * @returns True if it makes something, false for any other tool and for none
 */
export function isDrawTool(tool: TNullable<TTool>): tool is TToolKind {
  return tool !== null && !Object.values<TTool>(EStageTool).includes(tool);
}
