import type { TNullable } from "@eoussama/core";



/**
 * @description
 * A question the editor asks before doing something that cannot be taken back, or that the user may not have meant
 */
export interface IQuestion {

  /**
   * @description
   * What is asked, in a few words
   */
  readonly title: string;

  /**
   * @description
   * What going ahead does, and what it loses
   */
  readonly message: string;

  /**
   * @description
   * What the button that goes ahead says, such as "Delete"
   */
  readonly confirm: string;

  /**
   * @description
   * Whether going ahead loses something, which the button that does it shows
   */
  readonly destructive: boolean;

  /**
   * @description
   * What the button of the other way to go ahead says, such as "Don't save", or null when there is only one way
   */
  readonly alternative: TNullable<string>;
}

/**
 * @description
 * One of two versions of a project a question sets side by side, for the user to tell which goes on
 */
export interface IVersion {

  /**
   * @description
   * Where the version is, such as "In the file"
   */
  readonly title: string;

  /**
   * @description
   * What the project is called there
   */
  readonly name: string;

  /**
   * @description
   * How many TextDraws it has there
   */
  readonly count: number;

  /**
   * @description
   * When it was changed there, in milliseconds since the first of January 1970
   */
  readonly changedAt: number;

  /**
   * @description
   * What becomes of the other version when this one goes on
   */
  readonly outcome: string;

  /**
   * @description
   * What the button says that goes on with it
   */
  readonly choose: string;
}

/**
 * @description
 * A question about two versions of one project of which one is to go on
 */
export interface IVersionQuestion {

  /**
   * @description
   * What is asked, in a few words
   */
  readonly title: string;

  /**
   * @description
   * Why there are two versions, and how they differ
   */
  readonly message: string;

  /**
   * @description
   * The two versions
   */
  readonly versions: readonly [first: IVersion, second: IVersion];

  /**
   * @description
   * What the button of the way that leaves both as they are says
   */
  readonly alternative: string;
}

/**
 * @description
 * Whatever the editor asks: whether to go ahead with something, or which of two versions goes on
 */
export type TQuestion = IQuestion | IVersionQuestion;
