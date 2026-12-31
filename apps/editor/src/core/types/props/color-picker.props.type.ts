import type { IColorFollowing } from "../palette.type.ts";
import type { IColorTracksProps } from "./color-tracks.props.type.ts";



/**
 * @description
 * Props of the ColorPicker component
 */
export interface IColorPickerProps extends IColorTracksProps {

  /**
   * @description
   * Whether what the color is of has several, so that the one the picker shows is only where it starts
   */
  isMixed?: boolean;

  /**
   * @description
   * What the color has to do with palettes. The picker shows nothing of them unless it is given.
   */
  following?: IColorFollowing | undefined;
}
