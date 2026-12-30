/**
 * @description
 * Props of the PrefabName component
 */
export interface IPrefabNameProps {

  /**
   * @description
   * The id of the prefab
   */
  id: string;

  /**
   * @description
   * What it is called now
   */
  name: string;

  /**
   * @description
   * Told that the field is done with, whether the name was given or not
   *
   * @param isLeft - Whether it was left for something else, which has the focus now
   */
  onClose: (isLeft: boolean) => void;
}
