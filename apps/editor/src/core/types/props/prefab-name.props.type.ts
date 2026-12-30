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
   */
  onClose: () => void;
}
