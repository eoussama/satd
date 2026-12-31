import type { IAskedToast } from "../../test/toasts.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { recordToasts } from "../../test/toasts.ts";
import { NEW_PICTURE_ID } from "../consts/background.const.ts";
import { DEFAULT_SETTINGS } from "../consts/settings.const.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { readPicture, writePicture } from "../storage/pictures.helper.ts";
import { exportSettings, importSettings, resetSettings, resetShortcuts } from "./file.helper.ts";
import { serializeSettings } from "./settings.helper.ts";



const CHANGED = { ...DEFAULT_SETTINGS, canvas: { ...DEFAULT_SETTINGS.canvas, nudge: 4 } };

const PICTURE = { name: "server.png", type: "image/png", bytes: Uint8Array.from([137, 80, 78, 71]) };

let toasts: Array<IAskedToast> = [];
let stop: () => void = () => {};

/**
 * @description
 * Have the file input the editor asks through answer with a file, as the user picking it would
 *
 * @param name - What the file is called
 * @param text - What the file holds
 */
function pick(name: string, text: string): void {
  vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(function (this: HTMLInputElement) {
    Object.defineProperty(this, "files", { value: [new File([text], name)] });
    this.dispatchEvent(new Event("change"));
  });
}

describe("the file of the settings", () => {
  beforeEach(() => {
    ({ toasts, stop } = recordToasts());
  });

  afterEach(() => {
    stop();
    vi.restoreAllMocks();
  });

  describe("exporting", () => {
    it("should download the settings as they are, in a file a browser reads back, and say so", async () => {
      const create = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:satd");
      const links: Array<HTMLAnchorElement> = [];

      vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
        links.push(this);
      });
      useSettingsStore.getState().replace(CHANGED);

      await exportSettings();

      expect(links.map(link => link.download)).toEqual(["satd-settings.json"]);
      expect(await (create.mock.calls[0]?.[0] as Blob).text()).toBe(serializeSettings(CHANGED));
      expect(toasts.map(toast => toast.description)).toEqual(["Settings exported to satd-settings.json"]);
    });

    it("should say so when the file cannot be written", async () => {
      vi.spyOn(URL, "createObjectURL").mockImplementation(() => {
        throw new Error("Out of memory");
      });

      await exportSettings();

      expect(toasts).toMatchObject([{ description: "The settings could not be exported. Out of memory", type: EToastTone.ERROR }]);
    });
  });

  describe("importing", () => {
    it("should take the settings of the file at once, and say so", async () => {
      pick("mine.json", serializeSettings(CHANGED));

      await importSettings();

      expect(useSettingsStore.getState().settings).toEqual(CHANGED);
      expect(toasts.map(toast => toast.description)).toEqual(["Settings imported from mine.json"]);
    });

    it("should offer to bring back the settings that were", async () => {
      pick("mine.json", serializeSettings(CHANGED));

      await importSettings();
      toasts[0]?.actionProps?.onClick();

      expect(toasts[0]?.actionProps?.children).toBe("Undo");
      expect(useSettingsStore.getState().settings).toBe(DEFAULT_SETTINGS);
    });

    it("should refuse a file that is not settings, say what is wrong with it, and change nothing", async () => {
      useSettingsStore.getState().replace(CHANGED);
      pick("project.satd.json", "{\"version\":1,\"document\":{\"version\":1,\"name\":\"Speedometer\",\"textdraws\":[]},\"editor\":{}}");

      await importSettings();

      expect(useSettingsStore.getState().settings).toBe(CHANGED);
      expect(toasts).toMatchObject([{ description: "project.satd.json was not imported. There are no SATD settings in it, or a part of them is missing.", type: EToastTone.ERROR }]);
    });

    it("should refuse a file that is cut short", async () => {
      pick("mine.json", "{\"version\":1,\"canv");

      await importSettings();

      expect(useSettingsStore.getState().settings).toBe(DEFAULT_SETTINGS);
      expect(toasts[0]?.description).toBe("mine.json was not imported. There are no SATD settings in it, or a part of them is missing.");
    });

    it("should do nothing when the user picks no file", async () => {
      vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(function (this: HTMLInputElement) {
        this.dispatchEvent(new Event("cancel"));
      });

      await importSettings();

      expect(toasts).toEqual([]);
    });
  });

  describe("resetting", () => {
    it("should ask first, and leave the settings alone when the answer is no", async () => {
      useSettingsStore.getState().replace(CHANGED);

      const done = resetSettings();

      expect(useDialogStore.getState().question?.title).toBe("Reset all settings?");

      useDialogStore.getState().answer(EAnswer.CANCEL);
      await done;

      expect(useSettingsStore.getState().settings).toBe(CHANGED);
      expect(toasts).toEqual([]);
    });

    it("should put every setting back to its default once the answer is yes, and offer to bring them back", async () => {
      useSettingsStore.getState().replace(CHANGED);

      const done = resetSettings();

      useDialogStore.getState().answer(EAnswer.CONFIRM);
      await done;

      expect(useSettingsStore.getState().settings).toBe(DEFAULT_SETTINGS);
      expect(toasts.map(toast => toast.description)).toEqual(["Settings reset"]);

      toasts[0]?.actionProps?.onClick();

      expect(useSettingsStore.getState().settings).toBe(CHANGED);
    });

    it("should let go of the user's own picture for new projects with them, and bring it back with them", async () => {
      vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
      await writePicture(NEW_PICTURE_ID, PICTURE);

      const done = resetSettings();

      useDialogStore.getState().answer(EAnswer.CONFIRM);
      await done;

      expect(await readPicture(NEW_PICTURE_ID)).toEqual([null, null]);

      toasts[0]?.actionProps?.onClick();
      await vi.waitFor(async () => expect(await readPicture(NEW_PICTURE_ID)).toEqual([null, PICTURE]));
      closeDatabase();
      vi.unstubAllGlobals();
    });
  });

  describe("resetting the shortcuts", () => {
    const OWN = { "edit.undo": [{ mod: true, alt: false, shift: false, key: "u" }] };

    it("should ask first, and leave the shortcuts alone when the answer is no", async () => {
      useSettingsStore.getState().replace({ ...CHANGED, shortcuts: OWN });

      const done = resetShortcuts();

      expect(useDialogStore.getState().question?.title).toBe("Reset all shortcuts?");

      useDialogStore.getState().answer(EAnswer.CANCEL);
      await done;

      expect(useSettingsStore.getState().settings.shortcuts).toBe(OWN);
      expect(toasts).toEqual([]);
    });

    it("should give every command back its defaults once the answer is yes, and leave every other setting as it is", async () => {
      useSettingsStore.getState().replace({ ...CHANGED, shortcuts: OWN });

      const done = resetShortcuts();

      useDialogStore.getState().answer(EAnswer.CONFIRM);
      await done;

      expect(useSettingsStore.getState().settings).toEqual(CHANGED);
      expect(toasts.map(toast => toast.description)).toEqual(["Shortcuts reset"]);
    });

    it("should offer to bring back the shortcuts that were, and nothing else that changed since", async () => {
      useSettingsStore.getState().replace({ ...CHANGED, shortcuts: OWN });

      const done = resetShortcuts();

      useDialogStore.getState().answer(EAnswer.CONFIRM);
      await done;
      useSettingsStore.getState().setCanvas({ nudge: 7 });
      toasts[0]?.actionProps?.onClick();

      expect(useSettingsStore.getState().settings.shortcuts).toBe(OWN);
      expect(useSettingsStore.getState().settings.canvas.nudge).toBe(7);
    });
  });
});
