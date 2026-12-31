import { createDocument, createTextDraw } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { SETUP_PART, TOUR_PART } from "../consts/part.const.ts";
import { PROJECT_STORAGE_KEY, SETUP_STORAGE_KEY } from "../consts/storage.const.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { EPartFailure } from "../enums/part-failure.enum.ts";
import { ESettingsSection } from "../enums/settings-section.enum.ts";
import { PartError } from "../errors/part.error.ts";
import { createProject } from "../project/project.helper.ts";
import { showProject } from "../project/session.helper.ts";
import { isFirstUse, isSetupDue, offerSetup, watchSetup } from "./setup.helper.ts";



/**
 * @description
 * Read whether the window keeps that it asks how the editor is to start
 *
 * @returns True if it does, false otherwise
 */
function isAsking(): boolean {
  return sessionStorage.getItem(SETUP_STORAGE_KEY) === "true";
}

describe("the setup", () => {
  afterEach(() => vi.restoreAllMocks());

  describe("the first use", () => {
    it("should be a browser that keeps nothing of the editor, whatever else it keeps for the site", () => {
      localStorage.setItem("other", "1");
      localStorage.setItem("not.satd.project", "1");

      expect(isFirstUse()).toBe(false);
      expect(isSetupDue()).toBe(true);
      expect(isAsking()).toBe(true);
      expect(isFirstUse()).toBe(true);
    });

    it.each([PROJECT_STORAGE_KEY, "satd.settings", "satd.notices", "satd.whatever-comes"])("should not be one that keeps %s, which is left alone", (key) => {
      localStorage.setItem(key, "null");

      expect(isSetupDue()).toBe(false);
      expect(isAsking()).toBe(false);
      expect(localStorage.getItem(key)).toBe("null");
    });

    it("should go on in the window it was found in after a reload, though the browser keeps something by then, and not in another", () => {
      expect(isSetupDue()).toBe(true);

      localStorage.setItem(PROJECT_STORAGE_KEY, "\"one\"");

      expect(isSetupDue()).toBe(true);

      // Another window has a storage of its own.
      sessionStorage.clear();

      expect(isSetupDue()).toBe(false);
    });

    it("should not be a browser that keeps nothing at all, which would be asked each time", () => {
      vi.stubGlobal("localStorage", undefined);
      vi.stubGlobal("sessionStorage", undefined);

      expect(isSetupDue()).toBe(false);

      vi.unstubAllGlobals();
    });
  });

  describe("asking", () => {
    beforeEach(() => {
      isSetupDue();
      showProject("one", createProject(createDocument({ name: "Untitled" })));
    });

    it("should open the dialog once it is loaded, over whatever project there is where the editor does not show yet", async () => {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A" })));
      await offerSetup(() => false);

      expect(useDialogStore.getState().dialog).toBe(EDialog.SETUP);
      expect(isAsking()).toBe(true);
      // What comes after it is on its way as well.
      await expect(TOUR_PART.arrival).resolves.toBeDefined();
    });

    it("should open it later as well while nobody did anything", async () => {
      await offerSetup(() => true);

      expect(useDialogStore.getState().dialog).toBe(EDialog.SETUP);
    });

    it("should let it be once something was done, or something else is open, and not ask after a reload either", async () => {
      useDialogStore.getState().openSettings(ESettingsSection.CANVAS);
      await offerSetup(() => true);

      expect(useDialogStore.getState()).toMatchObject({ dialog: null, settings: true });
      expect(isAsking()).toBe(false);

      useDialogStore.getState().closeSettings();
      localStorage.clear();
      isSetupDue();
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A" })));
      await offerSetup(() => true);

      expect(useDialogStore.getState().dialog).toBeNull();
      expect(isAsking()).toBe(false);
    });

    it("should say nothing where it cannot be loaded, and ask after a reload", async () => {
      vi.spyOn(SETUP_PART, "load").mockResolvedValue([new PartError(EPartFailure.UNREACHED), null]);
      await offerSetup(() => false);

      expect(useDialogStore.getState().dialog).toBeNull();
      expect(isAsking()).toBe(true);
    });
  });

  describe("its end", () => {
    let stop: () => void = () => {};

    beforeEach(() => {
      stop = watchSetup();
      isSetupDue();
      useDialogStore.getState().openDialog(EDialog.SETUP);
    });

    afterEach(() => stop());

    it("should be noted as it is ended", () => {
      expect(isAsking()).toBe(true);

      useDialogStore.getState().closeDialog();

      expect(useDialogStore.getState().dialog).toBeNull();
      expect(isAsking()).toBe(false);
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

      expect(isAsking()).toBe(false);
    });

    it("should not be the command menu that is only looked at over it", () => {
      useDialogStore.getState().openMenu();

      expect(isAsking()).toBe(true);

      useDialogStore.getState().closeMenu();

      expect(isAsking()).toBe(true);
      expect(useDialogStore.getState().dialog).toBe(EDialog.SETUP);
    });

    it("should no longer be noted once nobody watches for it", () => {
      stop();
      useDialogStore.getState().closeDialog();

      expect(isAsking()).toBe(true);
    });
  });
});
