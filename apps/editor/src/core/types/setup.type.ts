/**
 * @description
 * What a step of the setup says over what it asks
 */
export interface ISetupPage {

  /**
   * @description
   * What the step is called, among the others on top
   */
  readonly name: string;

  /**
   * @description
   * What it is about
   */
  readonly title: string;

  /**
   * @description
   * What is to know of it, in a line under its title
   */
  readonly hint: string;

  /**
   * @description
   * What a screen reader is told as it takes the place of another
   */
  readonly said: string;
}
