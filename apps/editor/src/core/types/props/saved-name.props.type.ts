/**
 * @description
 * The props of the field something saved is given another name with
 */
export interface ISavedNameProps {

  /**
   * @description
   * The name it has
   */
  readonly name: string;

  /**
   * @description
   * What the field is called
   */
  readonly label: string;

  /**
   * @description
   * Called once with what was typed, which is the name it has where the user gave up
   *
   * @param name - What it is to be called
   * @param isLeft - Whether the field was left for something else
   */
  readonly onClose: (name: string, isLeft: boolean) => void;
}
