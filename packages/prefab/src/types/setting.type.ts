import type { ISetting, ISettingValue } from "@satd/model";



/**
 * @description
 * What is to be other about a setting of a prefab. What is not in it stays.
 */
export interface ISettingEdit extends Partial<Pick<ISetting, "name">> {

  /**
   * @description
   * The value it is given, and what a color follows, which is nothing unless it is there
   */
  readonly given?: Partial<Pick<ISettingValue, "named">> & Pick<ISettingValue, "value">;
}
