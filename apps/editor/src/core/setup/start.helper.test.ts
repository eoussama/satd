import type { IAskedToast } from "../../test/toasts.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { recordToasts } from "../../test/toasts.ts";
import { SETUP_PART, TOUR_PART } from "../consts/part.const.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { EPartFailure } from "../enums/part-failure.enum.ts";
import { ESettingsSection } from "../enums/settings-section.enum.ts";
import { ESetupPage } from "../enums/setup-page.enum.ts";
import { PartError } from "../errors/part.error.ts";
import { startSetup, startTour } from "./start.helper.ts";



describe("starting the setup and the tour again", () => {
  let toasts: Array<IAskedToast> = [];
  let stop: () => void = () => {};

  beforeEach(() => {
    ({ toasts, stop } = recordToasts());
    useDialogStore.getState().openSettings(ESettingsSection.EDITOR);
  });

  afterEach(() => {
    stop();
    vi.restoreAllMocks();
  });

  it("should open the setup on its first step in place of the settings, and end a tour that is under way", async () => {
    useDialogStore.getState().goTour(2);
    await startSetup();

    expect(useDialogStore.getState()).toMatchObject({ dialog: EDialog.SETUP, setupPage: ESetupPage.EDITOR, settings: false, tour: null });
  });

  it("should begin the tour in place of the settings, and begin it anew where it is under way", async () => {
    const steps: Array<number | null> = [];
    const unsubscribe = useDialogStore.subscribe(({ tour }, before) => tour !== before.tour && steps.push(tour));

    await startTour();

    expect(useDialogStore.getState()).toMatchObject({ dialog: null, settings: false, tour: 0 });

    useDialogStore.getState().goTour(3);
    await startTour();
    unsubscribe();

    // It is told that it ended, for what shows it to begin with the focus.
    expect(steps).toEqual([0, 3, null, 0]);
  });

  it.each([
    ["The setup", SETUP_PART, startSetup],
    ["The tour", TOUR_PART, startTour],
  ])("should say so where it cannot be loaded, leave the settings open and offer to try again: %s", async (what, part, start) => {
    vi.spyOn(part, "load").mockResolvedValueOnce([new PartError(EPartFailure.UNREACHED), null]);
    await start();

    expect(toasts.map(({ description }) => description)).toEqual([expect.stringMatching(new RegExp(`^${what} could not be loaded\\.`))]);
    expect(useDialogStore.getState()).toMatchObject({ dialog: null, settings: true, tour: null });
  });
});
