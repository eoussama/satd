/**
 * @description
 * What a number is kept within
 */
export interface INumberLimits {

  /**
   * @description
   * The least the number can be, nothing unless given
   */
  readonly min?: number;

  /**
   * @description
   * The most the number can be, nothing unless given
   */
  readonly max?: number;

  /**
   * @description
   * Whether only whole numbers are kept, as the game does for what it holds in 8 or 16 bits
   */
  readonly integer?: boolean;
}

/**
 * @description
 * The keys that change how large a step is
 */
export interface IStepKeys {

  /**
   * @description
   * Whether Shift is held, for a step ten times larger
   */
  readonly shiftKey: boolean;

  /**
   * @description
   * Whether Alt is held, for a step ten times finer
   */
  readonly altKey: boolean;
}
