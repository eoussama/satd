/**
 * @description
 * Something a screen reader was told
 */
export interface IAnnouncement {

  /**
   * @description
   * What tells it from every other, the same words said another time included
   */
  readonly id: number;

  /**
   * @description
   * The words
   */
  readonly message: string;
}

/**
 * @description
 * The state of what a screen reader is told beside what has the focus: the last few things that were said
 */
export interface IAnnounceState {

  /**
   * @description
   * What was said last, the newest at the end. More than one is kept, since two things can be said before the first was heard.
   */
  said: ReadonlyArray<IAnnouncement>;

  /**
   * @description
   * Say something, once whoever is read to has heard what is being said
   *
   * @param message - What to say. Nothing is said of an empty one.
   */
  say: (message: string) => void;
}
