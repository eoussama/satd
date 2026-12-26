import type { TNullable } from "@eoussama/core";
import type { TSeverity } from "@satd/model";



/**
 * @description
 * Props of the IssueMark component
 */
export interface IIssueMarkProps {

  /**
   * @description
   * How much the issue the mark stands for matters, which decides its shape and its color, or null for a note
   */
  severity: TNullable<TSeverity>;

  /**
   * @description
   * Classes for the mark, such as its size
   */
  className?: string;
}
