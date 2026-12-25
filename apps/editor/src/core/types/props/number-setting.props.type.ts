import type { INumberLimits } from "../number.type.ts";



/**
 * @description
 * Props of the NumberSetting component
 */
export interface INumberSettingProps extends Required<Pick<INumberLimits, "min" | "max">>, Pick<INumberLimits, "integer"> {

  /**
   * @description
   * The unit the number is in, in a letter or two, which is also the handle it is scrubbed by
   */
  unit: string;

  /**
   * @description
   * What the setting is called, for the tooltip of the field and for whoever does not see what it stands beside
   */
  title: string;

  /**
   * @description
   * The number of the setting
   */
  value: number;

  /**
   * @description
   * How much an arrow key, a notch of the wheel or a pixel of a scrub adds to the number
   */
  step: number;

  /**
   * @description
   * Called with the number to set, each time it changes
   *
   * @param value - The number
   */
  onChange: (value: number) => void;
}
