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

  /**
   * @description
   * Whether it cannot be set. The fieldset it stands in turns off every control the browser knows by itself, and one that is made of anything else has to be told.
   */
  disabled?: boolean;
}
