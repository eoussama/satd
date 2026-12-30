/**
 * @description
 * Props of the LayerName component
 */
export interface ILayerNameProps {

  /**
   * @description
   * The id of the TextDraw being renamed
   */
  id: string;

  /**
   * @description
   * The name the TextDraw has, which the field starts with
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
