/**
 * @description
 * Something the setup turns on and off
 */
export interface ISwitchItem {

  /**
   * @description
   * What it is called, which stands beside its switch
   */
  readonly label: string;

  /**
   * @description
   * Whether it is on
   */
  readonly isOn: boolean;

  /**
   * @description
   * Turns it on or off
   *
   * @param isOn - Whether it is to be on
   */
  readonly set: (isOn: boolean) => void;
}

/**
 * @description
 * Props of the SwitchList component
 */
export interface ISwitchListProps {

  /**
   * @description
   * What is turned on and off, in the order it is offered
   */
  items: ReadonlyArray<ISwitchItem>;
}
