import type { TStageTool } from "../enums/stage-tool.enum.ts";
import type { IStageToolHint } from "../types/tool.type.ts";

import { t } from "@satd/language";
import { SAMPLE_KEYS_HINT } from "../consts/sample.const.ts";
import { EStageTool } from "../enums/stage-tool.enum.ts";
import { describeColorGoal } from "../sample/give.helper.ts";
import { getAltName } from "../utils/key-name.ts";



/**
 * @description
 * What each tool that draws nothing says of itself
 */
const HINTS: Readonly<Record<TStageTool, () => IStageToolHint>> = {
  [EStageTool.COLOR]: () => ({ click: describeColorGoal(), more: SAMPLE_KEYS_HINT }),
  [EStageTool.ZOOM]: () => ({ click: t("tool.clickToZoomInThere"), more: t("tool.altnameAndClickToZoomOutDrag", { altName: getAltName() }) }),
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
