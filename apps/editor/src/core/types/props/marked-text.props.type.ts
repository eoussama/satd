/**
 * @description
 * Props of the MarkedText component
 */
export interface IMarkedTextProps {

  /**
   * @description
   * The text
   */
  text: string;

  /**
   * @description
   * The letters that are marked, each run of them from its first letter to the one after its last, in order
   */
  marks: ReadonlyArray<readonly [start: number, end: number]>;
}
