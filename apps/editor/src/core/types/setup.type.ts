/**
 * @description
 * What a page of the setup says over and beside what it asks
 */
export interface ISetupPage {

  /**
   * @description
   * What the page is
   */
  readonly title: string;

  /**
   * @description
   * What is to know of it, in a line under its title
   */
  readonly hint: string;

  /**
   * @description
   * Which page of how many it is, for the eye
   */
  readonly place: string;

  /**
   * @description
   * The same for whoever has it read out, who does not see that it stands at the corner of a page
   */
  readonly spokenPlace: string;

  /**
   * @description
   * What a screen reader is told as the page takes the place of the other
   */
  readonly said: string;
}
