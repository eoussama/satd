import type { ITool } from "../types/index.ts";

import { checkTool } from "./check.tool.ts";
import { compareTool } from "./compare.tool.ts";
import { exportTool } from "./export.tool.ts";
import { findTool } from "./find.tool.ts";
import { guideTool } from "./guide.tool.ts";
import { importTool } from "./import.tool.ts";
import { lookTool } from "./look.tool.ts";
import { measureTool } from "./measure.tool.ts";
import { openTool } from "./open.tool.ts";
import { templateTool } from "./template.tool.ts";
import { writeTool } from "./write.tool.ts";



/**
 * @description
 * Everything an AI can have done, in the order it is told of it
 */
export const TOOLS = [guideTool, templateTool, writeTool, lookTool, checkTool, measureTool, compareTool, findTool, exportTool, importTool, openTool] as unknown as ReadonlyArray<ITool>;
