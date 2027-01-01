import type { IDocument, ISettingPlace } from "@satd/model";



/**
 * @description
 * Props of the PrefabSettingButton component
 */
export interface IPrefabSettingButtonProps {

  /**
   * @description
   * What the button is beside, for whoever does not see that: what the field there is called
   */
  title: string;

  /**
   * @description
   * Tells what takes a setting with it. It is only asked in a prefab.
   *
   * @param document - The document of the prefab
   * @returns The places, which are none where nothing there can take one
   */
  toPlaces: (document: IDocument) => ReadonlyArray<ISettingPlace>;
}
