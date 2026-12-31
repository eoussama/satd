import { startSetup, startTour } from "../setup/start.helper.ts";



/**
 * @description
 * Something of the first use that can be started again, as the settings and the command menu offer it
 */
interface IFirstStep {

  /**
   * @description
   * What tells it from the other
   */
  readonly id: string;

  /**
   * @description
   * What it is called
   */
  readonly title: string;

  /**
   * @description
   * What it is, in a line under its name
   */
  readonly hint: string;

  /**
   * @description
   * What its button is called for whoever does not see what it stands beside. It has the word the button shows in it.
   */
  readonly label: string;

  /**
   * @description
   * The other names people look for it by
   */
  readonly words: string;

  /**
   * @description
   * Starts it
   */
  readonly start: () => Promise<void>;
}

/**
 * @description
 * What of the first use can be started again, in the order it comes there
 */
export const FIRST_STEPS: ReadonlyArray<IFirstStep> = [
  {
    id: "setup",
    title: "Set up SATD again",
    hint: "How the editor looks and works, the server, the background and what the game shows, then your game's files.",
    label: "Start the setup again",
    words: "setup, wizard, first use, welcome, onboarding, start",
    start: startSetup,
  },
  {
    id: "tour",
    title: "Take the tour",
    hint: "Five short steps through the editor.",
    label: "Start the tour",
    words: "tour, tutorial, introduction, first steps, how to, help",
    start: startTour,
  },
];
