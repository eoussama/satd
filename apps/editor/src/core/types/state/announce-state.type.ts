/**
 * @description
 * The state of what a screen reader is told beside what has the focus: the last thing that was said
 */
export interface IAnnounceState {

  /**
   * @description
   * What was said last, empty until something is
   */
  message: string;

  /**
   * @description
   * How many things were said so far, which tells the same words said twice from words said once
   */
  count: number;

  /**
   * @description
   * Say something, once whoever is read to has heard what is being said
   *
   * @param message - What to say. Nothing is said of an empty one.
   */
  say: (message: string) => void;
}
