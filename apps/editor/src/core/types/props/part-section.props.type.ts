import type { IMeantPiece } from "../../piece/own.helper.ts";



/**
 * @description
 * Props of the PartSection component
 */
export interface IPartSectionProps {

  /**
   * @description
   * The parts that are selected, all of one thing that is ready-made
   */
  parts: ReadonlyArray<IMeantPiece>;
}
