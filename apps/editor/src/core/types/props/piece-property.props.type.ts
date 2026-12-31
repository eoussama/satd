import type { TPieceSettingInfo } from "@satd/model";

import type { IPieceField } from "../piece-field.type.ts";
import type { IPiecesProps } from "./pieces.props.type.ts";



/**
 * @description
 * The props of the field of a setting of what is ready-made
 */
export interface IPiecePropertyProps<T extends TPieceSettingInfo = TPieceSettingInfo> extends IPiecesProps {

  /**
   * @description
   * The setting
   */
  field: IPieceField<T>;
}
