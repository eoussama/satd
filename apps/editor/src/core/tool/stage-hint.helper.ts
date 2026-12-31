import type { TStageTool } from "../enums/stage-tool.enum.ts";
import type { IStageToolHint } from "../types/tool.type.ts";

import { EStageTool } from "../enums/stage-tool.enum.ts";
import { getAltName } from "../utils/key-name.ts";



/**
 * @description
 * What each tool that draws nothing says of itself
 */
const HINTS: Readonly<Record<TStageTool, () => IStageToolHint>> = {
  [EStageTool.ZOOM]: () => ({ click: "Click to zoom in there", more: `${getAltName()} and click to zoom out, drag to fill the view with a frame` }),
};

/**
 * @description
 * Tell what a tool that is taken up and draws nothing does with a click, and what else there is to do with it
 *
 * @param tool - The tool
 * @returns What to say of it
 */
export function describeStageTool(tool: TStageTool): IStageToolHint {
  return HINTS[tool]();
}
