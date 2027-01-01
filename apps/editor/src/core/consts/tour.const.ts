import type { ITourStep } from "../types/tour.type.ts";

import { t } from "@satd/language";



/**
 * @description
 * What stands for the shortcut in what a step says of it
 */
export const TOUR_KEYS = "{keys}";

/**
 * @description
 * The steps of the tour, in their order: what makes something, what changes it, what goes with it, what comes of it, and what finds everything.
 * Each points at the parts of the editor that have its target in `data-tour`, which Tour.test.tsx holds the editor to.
 */
export const TOUR_STEPS: readonly [ITourStep, ...ReadonlyArray<ITourStep>] = [
  {
    target: "tools",
    side: "inline-end",
    title: t("tour.putSomethingOnTheScreen"),
    text: t("tour.pickAToolAndDrawWithIt"),
  },
  {
    target: "panel",
    side: "inline-start",
    title: t("tour.changeWhatIsSelected"),
    text: t("tour.itsTextItsPlaceAndItsColors"),
    otherwise: {
      target: "panel-button",
      text: t("tour.itsTextItsPlaceAndItsColors2"),
    },
  },
  {
    target: "extras",
    side: "bottom",
    title: t("tour.seeWhatGoesWithIt"),
    text: t("tour.hudShowsTheMapTheChatAnd"),
  },
  {
    target: "outcome",
    side: "bottom",
    title: t("tour.tryItThenTakeItAlong"),
    text: t("tour.previewShowsTheScreenAsAPlayer"),
  },
  {
    target: "search",
    side: "bottom",
    title: t("tour.findAnything"),
    text: t("tour.typeWhatYouWantToDoOr"),
    keys: t("tour.tourkeysOpensItFromAnywhere", { tourKeys: TOUR_KEYS }),
  },
];
