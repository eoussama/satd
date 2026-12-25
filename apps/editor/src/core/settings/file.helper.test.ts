import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { DEFAULT_SETTINGS } from "../consts/settings.const.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { toastManager } from "../toast/toast.helper.ts";
import { exportSettings, importSettings, resetSettings } from "./file.helper.ts";
import { serializeSettings } from "./settings.helper.ts";



/**
 * @description
 * A toast as the editor asked for it
 */
interface IAskedToast {

  /**
   * @description
   * What the toast says
   */
  readonly description: string;

  /**
   * @description
   * What the toast is for
   */
  readonly type: string;

  /**
   * @description
   * What the button of the toast is given, when the toast offers to do something
   */
  readonly actionProps?: { readonly children: string; readonly onClick: () => void };
}

const CHANGED = { ...DEFAULT_SETTINGS, canvas: { ...DEFAULT_SETTINGS.canvas, nudge: 4 } };

let toasts: Array<IAskedToast> = [];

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
    toasts = [];
    vi.spyOn(toastManager, "add").mockImplementation((toast) => {
      toasts.push(toast as IAskedToast);

      return "toast";
    });
  });

  afterEach(() => {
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
      pick("project.satd.json", "{\"version\":4,\"document\":{}}");

      await importSettings();

      expect(useSettingsStore.getState().settings).toBe(DEFAULT_SETTINGS);
      expect(toasts).toMatchObject([{ description: "project.satd.json was not imported. The settings cannot be read. version: expected 1", type: EToastTone.ERROR }]);
    });

    it("should refuse a file that is cut short", async () => {
      pick("mine.json", "{\"version\":1,\"canv");

      await importSettings();

      expect(useSettingsStore.getState().settings).toBe(DEFAULT_SETTINGS);
      expect(toasts[0]?.description).toBe("mine.json was not imported. The settings cannot be read. expected a JSON object");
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
  });
});
