import type { TNullable } from "@eoussama/core";
import type { ISetting, ISettingPlace, TSettingKind } from "@satd/model";



/**
 * @description
 * Props of the PrefabSettingPage component
 */
export interface IPrefabSettingPageProps {

  /**
   * @description
   * What takes a setting with it
   */
  places: ReadonlyArray<ISettingPlace>;

  /**
   * @description
   * What a setting of that is: a color, a text or a number
   */
  kind: TSettingKind;

  /**
   * @description
   * The setting all of it takes, or null where it takes none, or not the same
   */
  taken: TNullable<ISetting>;

  /**
   * @description
   * Called once there is nothing more to do there
   */
  onDone: () => void;
}
