import type { ISheetProblemLine } from "../sheet.type.ts";



/**
 * @description
 * Props of the ProblemList component
 */
export interface IProblemListProps {

  /**
   * @description
   * What is wrong with the text, in the order of the text
   */
  problems: ReadonlyArray<ISheetProblemLine>;

  /**
   * @description
   * Called with the problem that is clicked
   *
   * @param problem - The problem
   */
  onPick: (problem: ISheetProblemLine) => void;
}
