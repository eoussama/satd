/**
 * @description
 * The props of the field something is given another name with
 */
export interface INameFieldProps {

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
   * The classes of the field that are of the place it is in
   */
  readonly className?: string;

  /**
   * @description
   * Called once with what was typed, which is nothing where the user gave up: a name that is empty is none
   *
   * @param text - What was typed
   * @param isLeft - Whether the field was left for something else, which has the focus now
   */
  readonly onClose: (text: string, isLeft: boolean) => void;
}
