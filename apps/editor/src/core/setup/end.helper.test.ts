import { createTextDraw } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { TOUR_PART } from "../consts/part.const.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { EPartFailure } from "../enums/part-failure.enum.ts";
import { PartError } from "../errors/part.error.ts";
import { startProject } from "../project/session.helper.ts";
import { beginEmpty } from "../start/leave.helper.ts";
import { isAtStart } from "../start/shown.helper.ts";
import { endSetup, endTour, watchSetup } from "./end.helper.ts";
import { isFirstUse, isSetupDue } from "./setup.helper.ts";



/**
 * @description
 * Read what shows of the setup and the tour
 *
 * @returns The dialog that is open and the step of the tour
 */
function read(): object {
  const { dialog, tour } = useDialogStore.getState();

  return { dialog, tour };
}

describe("the end of the setup and of the tour", () => {
  beforeEach(() => {
    isSetupDue();
    startProject("one");
    useDialogStore.getState().openDialog(EDialog.SETUP);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it("should be followed by the tour for whoever went through the setup on a first use, and not for whoever skipped it", () => {
    vi.spyOn(TOUR_PART, "get").mockReturnValue({ default: () => null });
    endSetup(true);

    expect(read()).toEqual({ dialog: null, tour: 0 });

    useDialogStore.getState().goTour(null);
    useDialogStore.getState().openDialog(EDialog.SETUP);
    endSetup(false);

    expect(read()).toEqual({ dialog: null, tour: null });
  });

  it("should give way to the start page on a first use, with the tour once a project is begun there", async () => {
    const stop = watchSetup();

    vi.spyOn(TOUR_PART, "get").mockReturnValue({ default: () => null });
    endSetup(true);

    expect(isAtStart()).toBe(true);
    expect(read()).toEqual({ dialog: null, tour: null });

    beginEmpty();
    await vi.waitFor(() => expect(read()).toEqual({ dialog: null, tour: 0 }));

    stop();
  });

  it("should leave a project alone that somebody is at work in by then, and whatever was opened in its place", () => {
    const stop = watchSetup();

    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A" })));
    endSetup(false);

    expect(isAtStart()).toBe(false);

    sessionStorage.clear();
    localStorage.clear();
    isSetupDue();
    startProject("two");
    useDialogStore.getState().openDialog(EDialog.SETUP);
    useDialogStore.getState().openDialog(EDialog.EXPORT_PAWN);

    expect(isAtStart()).toBe(false);

    stop();
  });

  it("should not be followed by it where the setup was started again", () => {
    vi.spyOn(TOUR_PART, "get").mockReturnValue({ default: () => null });
    sessionStorage.clear();
    endSetup(true);

    expect(read()).toEqual({ dialog: null, tour: null });
  });

  describe("on a slow line", () => {
    let arrive: (part: Awaited<ReturnType<typeof TOUR_PART.load>>) => void = () => {};

    beforeEach(() => {
      vi.spyOn(TOUR_PART, "get").mockReturnValue(null);
      vi.spyOn(TOUR_PART, "load").mockReturnValue(new Promise((resolve) => {
        arrive = resolve;
      }));
      endSetup(true);
    });

    it("should be followed by the tour once that arrives", async () => {
      expect(read()).toEqual({ dialog: null, tour: null });

      arrive([null, { default: () => null }]);
      await vi.waitFor(() => expect(read()).toEqual({ dialog: null, tour: 0 }));
    });

    it("should not be, once somebody is at work", async () => {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A" })));
      arrive([null, { default: () => null }]);
      await Promise.resolve();
      await Promise.resolve();

      expect(read()).toEqual({ dialog: null, tour: null });
    });

    it("should not be where it cannot be loaded, of which nothing is said", async () => {
      arrive([new PartError(EPartFailure.UNREACHED), null]);
      await Promise.resolve();
      await Promise.resolve();

      expect(read()).toEqual({ dialog: null, tour: null });
    });
  });

  describe("a setup that closes", () => {
    let stop: () => void = () => {};

    beforeEach(() => {
      stop = watchSetup();
    });

    afterEach(() => stop());

    it("should be noted as it is ended", () => {
      expect(isFirstUse()).toBe(true);

      useDialogStore.getState().closeDialog();

      expect(useDialogStore.getState().dialog).toBeNull();
      expect(isFirstUse()).toBe(false);
    });

    it.each([
      ["the settings", () => useDialogStore.getState().openSettings()],
      ["the preview", () => useDialogStore.getState().openPreview()],
      ["another dialog", () => useDialogStore.getState().openDialog(EDialog.EXPORT_PAWN)],
      ["what is done from the command menu", () => {
        useDialogStore.getState().openMenu();
        useDialogStore.getState().closeMenu(false);
      }],
    ])("should be noted as %s takes its place", (_, open) => {
      open();

      expect(isFirstUse()).toBe(false);
    });

    it("should not be the command menu that is only looked at over it", () => {
      useDialogStore.getState().openMenu();

      expect(isFirstUse()).toBe(true);

      useDialogStore.getState().closeMenu();

      expect(isFirstUse()).toBe(true);
      expect(useDialogStore.getState().dialog).toBe(EDialog.SETUP);
    });

    it("should no longer be noted once nobody watches for it", () => {
      stop();
      useDialogStore.getState().closeDialog();

      expect(isFirstUse()).toBe(true);
    });
  });

  it("should give the canvas the keys as the tour ends", () => {
    const canvas = document.body.appendChild(document.createElement("div"));

    canvas.dataset.slot = "canvas";
    canvas.tabIndex = -1;
    useDialogStore.getState().goTour(3);
    endTour();

    expect(useDialogStore.getState().tour).toBeNull();
    expect(document.activeElement).toBe(canvas);
  });
});
