import type { IPalette } from "@satd/model";



/**
 * @description
 * Props of the PaletteName component
 */
export interface IPaletteNameProps {

  /**
   * @description
   * The palette
   */
  palette: IPalette;

  /**
   * @description
   * Called once the name was given or given up on
   *
   * @param isLeft - Whether it was by leaving the field for something else
   */
  onClose: (isLeft: boolean) => void;
}
