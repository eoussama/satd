/**
 * @description
 * What a browser tells the page when it can install the editor as an app: its offer, which the page keeps to take up later.
 * Only some browsers make one, and none does once the editor is installed.
 */
export interface IInstallOffer extends Event {

  /**
   * @description
   * Take the browser up on its offer: it asks the user whether to install, in a dialog of its own.
   * An offer is taken up once, whatever the user answers.
   *
   * @returns A promise that settles once the user was asked
   */
  readonly prompt: () => Promise<unknown>;
}
