import type { ICodeBlock, ICodeMark } from "../code.type.ts";



/**
 * @description
 * Props of the CodeBlock component
 */
export interface ICodeBlockProps {

  /**
   * @description
   * The code the block is of
   */
  source: string;

  /**
   * @description
   * The lines to show, with the stretches of them that have a color
   */
  block: ICodeBlock;

  /**
   * @description
   * The marks beside the lines of the block, and of no other
   */
  marks: ReadonlyArray<ICodeMark>;
}
