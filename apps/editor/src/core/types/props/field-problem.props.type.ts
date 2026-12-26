/**
 * @description
 * Props of the FieldProblem component
 */
export interface IFieldProblemProps {

  /**
   * @description
   * The id of the words, by which the field says that they are about it
   */
  id: string;

  /**
   * @description
   * What is wrong with what is typed
   */
  message: string;

  /**
   * @description
   * Where the words lie under the field, against its right edge unless given
   */
  className?: string;
}
