import type { TTextDrawKind } from "../../enums/textdraw-kind.enum.ts";



/**
 * @description
 * Props of the KindIcon component
 */
export interface IKindIconProps {

  /**
   * @description
   * The kind of TextDraw the icon stands for
   */
  kind: TTextDrawKind;

  /**
   * @description
   * Classes for the icon, such as its size
   */
  className?: string;
}
