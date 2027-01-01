import type { IMeantCopy } from "../prefab.type.ts";



/**
 * @description
 * Props of the CopySettings component
 */
export interface ICopySettingsProps {

  /**
   * @description
   * The copies of a prefab that are meant by what is selected
   */
  copies: ReadonlyArray<IMeantCopy>;
}
