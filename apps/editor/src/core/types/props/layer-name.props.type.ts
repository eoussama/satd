import type { IMemberKey } from "@satd/model";



/**
 * @description
 * Props of the LayerName component
 */
export interface ILayerNameProps {

  /**
   * @description
   * The TextDraw or the group being renamed
   */
  unit: IMemberKey;

  /**
   * @description
   * The name it has, which the field starts with
   */
  name: string;

  /**
   * @description
   * Called once the renaming is over, whether the name was kept or given up on
   *
   * @param left - Whether the field was left for something else, which has the focus now, rather than closed from the keyboard
   */
  onClose: (left: boolean) => void;
}
