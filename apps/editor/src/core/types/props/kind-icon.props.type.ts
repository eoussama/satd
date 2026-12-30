import type { TToolKind } from "../../enums/tool-kind.enum.ts";



/**
 * @description
 * Props of the KindIcon component
 */
export interface IKindIconProps {

  /**
   * @description
   * The kind of TextDraw the icon stands for, or a prefab
   */
  kind: TToolKind;

  /**
   * @description
   * Classes for the icon, such as its size
   */
  className?: string;
}
