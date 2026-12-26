import type { TNullable } from "@eoussama/core";
import type { TSeverity } from "@satd/model";



/**
 * @description
 * Something to say of a place in some code, as a list of notes shows it
 */
export interface INote {

  /**
   * @description
   * What tells the note from the others of its list
   */
  readonly key: string;

  /**
   * @description
   * How much it matters, or null for what is only good to know
   */
  readonly severity: TNullable<TSeverity>;

  /**
   * @description
   * What it is about: the name of a TextDraw, or a line of the code
   */
  readonly title: string;

  /**
   * @description
   * Where in the code it is, beside what it is about, or null when that says it already
   */
  readonly place: TNullable<string>;

  /**
   * @description
   * What there is to say, in plain words
   */
  readonly message: string;
}
