import { t } from "@satd/language";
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
    title: t("firstSteps.setUpSatdAgain"),
    hint: t("firstSteps.howTheEditorLooksAndWorksThe"),
    label: t("firstSteps.startTheSetupAgain"),
    words: t("firstSteps.setupWizardFirstUseWelcomeOnboardingStart"),
    start: startSetup,
  },
  {
    id: "tour",
    title: t("firstSteps.takeTheTour"),
    hint: t("firstSteps.fiveShortStepsThroughTheEditor"),
    label: t("firstSteps.startTheTour"),
    words: t("firstSteps.tourTutorialIntroductionFirstStepsHowTo"),
    start: startTour,
  },
];
