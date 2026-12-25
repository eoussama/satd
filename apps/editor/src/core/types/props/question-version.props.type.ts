import type { IVersion } from "../question.type.ts";



/**
 * @description
 * Props of the QuestionVersion component
 */
export interface IQuestionVersionProps {

  /**
   * @description
   * The version
   */
  version: IVersion;

  /**
   * @description
   * Whether it was changed after the other one
   */
  newer: boolean;

  /**
   * @description
   * Called once this version is the one to go on
   */
  onChoose: () => void;
}
