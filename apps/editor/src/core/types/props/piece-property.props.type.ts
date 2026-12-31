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
   * Whether it cannot be set. The fields around it turn off what is a control of the browser's own, and nothing else, so what is none has to be told.
   */
  disabled?: boolean;
}
