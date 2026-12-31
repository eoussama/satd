import type { TStageTool } from "../../enums/stage-tool.enum.ts";



/**
 * @description
 * Props of the StageToolIcon component
 */
export interface IStageToolIconProps {

  /**
   * @description
   * The tool the icon stands for
   */
  tool: TStageTool;

  /**
   * @description
   * Classes for the icon, such as its size
   */
  className?: string;
}
