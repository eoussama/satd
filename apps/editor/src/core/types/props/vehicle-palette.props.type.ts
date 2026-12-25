import type { TShared } from "../../properties/mixed.helper.ts";



/**
 * @description
 * Props of the VehiclePalette component
 */
export interface IVehiclePaletteProps {

  /**
   * @description
   * What the palette picks, in full, for whoever does not see what it opens from: "Vehicle color 1"
   */
  title: string;

  /**
   * @description
   * The number of the color that is set, -1 for none, or the mark that the selected TextDraws differ
   */
  value: TShared<number>;

  /**
   * @description
   * Called with the number of the color that is picked, or with -1 for none
   *
   * @param number - The number
   */
  onPick: (number: number) => void;
}
