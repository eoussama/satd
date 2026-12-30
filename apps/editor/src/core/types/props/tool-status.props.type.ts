import type { TToolKind } from "../../enums/tool-kind.enum.ts";



/**
 * @description
 * Props of the ToolStatus component
 */
export interface IToolStatusProps {

  /**
   * @description
   * What the tool draws or puts on the canvas
   */
  kind: TToolKind;
}
