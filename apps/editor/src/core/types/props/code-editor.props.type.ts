import type { TNullable } from "@eoussama/core";

import type { ICodeMark, ILineRange } from "../code.type.ts";



/**
 * @description
 * Props of the CodeEditor component
 */
export interface ICodeEditorProps {

  /**
   * @description
   * What the code is called, for whoever does not see it
   */
  label: string;

  /**
   * @description
   * What the field says while it holds no code
   */
  placeholder: string;

  /**
   * @description
   * The code, with a line feed at the end of each line
   */
  source: string;

  /**
   * @description
   * Where the caret stands as the field appears, counted in characters from the start of the code
   */
  caret: number;

  /**
   * @description
   * What the lines of the code are marked with
   */
  marks: ReadonlyArray<ICodeMark>;

  /**
   * @description
   * The lines to light up and bring into view, or null for none
   */
  range: TNullable<ILineRange>;

  /**
   * @description
   * Called with the code each time it changes
   *
   * @param source - The code
   * @param caret - Where the caret is in it, which only the field says that stands there while what this one is made with is on its way
   */
  onChange: (source: string, caret?: number) => void;
}
