import type { LucideIcon } from "lucide-react";
import type { JSX } from "react";

import type { TStageTool } from "../../../core/enums/stage-tool.enum.ts";
import type { IStageToolIconProps } from "../../../core/types/props/stage-tool-icon.props.type.ts";

import { Pipette, ZoomIn } from "lucide-react";
import { EStageTool } from "../../../core/enums/stage-tool.enum.ts";



/**
 * @description
 * The icon each tool is shown with that draws nothing: a magnifying glass for the one that zooms, and a pipette for the one that takes a color
 */
const ICONS: Readonly<Record<TStageTool, LucideIcon>> = {
  [EStageTool.ZOOM]: ZoomIn,
  [EStageTool.COLOR]: Pipette,
};

/**
 * @description
 * The icon of a tool that draws nothing. It has no color of its own, since it stands for no kind of TextDraw.
 * It is decoration: what it stands beside says in words what the tool is.
 *
 * @param props - The stage tool icon props
 * @returns The rendered icon
 */
function StageToolIcon(props: IStageToolIconProps): JSX.Element {
  const { tool, className } = props;
  const Icon = ICONS[tool];

  return <Icon aria-hidden="true" className={className} />;
}

export default StageToolIcon;
