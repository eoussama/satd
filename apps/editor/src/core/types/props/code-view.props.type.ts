import type { TNullable } from "@eoussama/core";
import type { ReactNode } from "react";

import type { ICode, ICodeMark, ILineRange } from "../code.type.ts";



/**
 * @description
 * Props of the CodeView component
 */
export interface ICodeViewProps {

  /**
   * @description
   * What the code is called, for whoever does not see it
   */
  label: string;

  /**
   * @description
   * The code to show
   */
  code: ICode;

  /**
   * @description
   * What the lines of the code are marked with. No line is unless given.
   */
  marks?: ReadonlyArray<ICodeMark>;

  /**
   * @description
   * The lines to light up and bring into view, or null for none, which it is unless given.
   * They are brought into view again each time another range is given, one of the same lines included.
   */
  range?: TNullable<ILineRange>;

  /**
   * @description
   * What lies over the code and scrolls with it, such as the field it is typed in. Nothing unless given, and the code is then only read.
   */
  children?: ReactNode;
}
