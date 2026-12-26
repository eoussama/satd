import type { TNullable } from "@eoussama/core";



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
   * What was done just now and is still to be told, in the words of what did it, or null while nothing is
   */
  done: TNullable<string>;

  /**
   * @description
   * Say something, once whoever is read to has heard what is being said
   *
   * @param message - What to say. Nothing is said of an empty one.
   */
  say: (message: string) => void;

  /**
   * @description
   * Have it told what was done from somewhere that is gone by then, as the command menu is. It is told once, along with what came of it:
   * where a change of the document or of the selection tells more, that is said in its place.
   *
   * @param words - What was done, in a few words
   */
  finish: (words: string) => void;

  /**
   * @description
   * Take what was done to tell it
   *
   * @returns The words, or null when nothing is still to be told
   */
  takeDone: () => TNullable<string>;
}
