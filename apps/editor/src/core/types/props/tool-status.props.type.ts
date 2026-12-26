import type { TTextDrawKind } from "../../enums/textdraw-kind.enum.ts";



/**
 * @description
 * Props of the ToolStatus component
 */
export interface IToolStatusProps {

  /**
   * @description
   * The kind of TextDraw the tool draws
   */
  kind: TTextDrawKind;
}
