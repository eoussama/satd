import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { countSteps, fillDocument, readTextDraw } from "../../test/menu.ts";
import { SETTINGS_STORAGE_KEY } from "../consts/storage-prefix.const.ts";
import { EBackground } from "../enums/background.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { ETheme } from "../enums/theme.enum.ts";
import { hasOnlyShown, isOnlyShown } from "../project/shown.helper.ts";
import { updateSelectionGesture } from "../properties/edit.helper.ts";
import { toSettingsRecord } from "../settings/settings.helper.ts";
import { beginSettingsTrial, beginViewTrial, openTrial, readMenuSettings, readSelected, readView, toDocumentTrial } from "./trial.helper.ts";



/**
 * @description
 * Show a text on the canvas for what is selected
 *
 * @param text - The text
 * @returns What shows it
 */
function toText(text: string): () => void {
  return () => updateSelectionGesture(textdraw => ({ ...textdraw, text }));
}

describe("the values that are gone through", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame"] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("of a property", () => {
    beforeEach(() => fillDocument({ id: "Speedo", text: "120" }));

    it("should show in the next frame, and be no step of the history", () => {
      const trial = openTrial(toDocumentTrial("Edit text"));
      const { history } = useDocumentStore.getState();

      trial.show(toText("90"));

      expect(readTextDraw().text).toBe("120");

      vi.advanceTimersToNextFrame();

      expect(readTextDraw().text).toBe("90");
      expect(readSelected()[0]?.text).toBe("120");

      trial.stop();

      expect(useDocumentStore.getState().history).toBe(history);
      expect(countSteps()).toBe(1);
    });

    it("should show the last one alone when they are gone through faster than the frames", () => {
      const trial = openTrial(toDocumentTrial("Edit text"));
      const shown = vi.fn();

      trial.show(shown);
      trial.show(toText("60"));
      vi.advanceTimersToNextFrame();

      expect(shown).not.toHaveBeenCalled();
      expect(readTextDraw().text).toBe("60");

      trial.stop();
    });

    it("should show everything as it is set again when nothing is to show, and go on from there", () => {
      const trial = openTrial(toDocumentTrial("Edit text"));

      trial.show(toText("90"));
      vi.advanceTimersToNextFrame();
      trial.show(null);
      vi.advanceTimersToNextFrame();

      expect(readTextDraw().text).toBe("120");

      trial.show(toText("60"));
      vi.advanceTimersToNextFrame();

      expect(readTextDraw().text).toBe("60");

      trial.stop();

      expect(readTextDraw().text).toBe("120");
    });

    it("should not show one that was still to show as it is stopped", () => {
      const trial = openTrial(toDocumentTrial("Edit text"));

      trial.show(toText("90"));
      trial.stop();
      vi.advanceTimersToNextFrame();

      expect(readTextDraw().text).toBe("120");
    });
  });

  it("should be told from every other change of a store", () => {
    fillDocument({ id: "Speedo" });

    const heard: Array<boolean> = [];
    const stop = useDocumentStore.subscribe(() => heard.push(isOnlyShown()));
    const trial = openTrial(toDocumentTrial("Edit text"));

    trial.show(toText("90"));
    vi.advanceTimersToNextFrame();
    trial.stop();

    expect(heard.length).toBeGreaterThan(0);
    expect(heard.every(only => only)).toBe(true);

    useDocumentStore.getState().select([]);

    expect(heard.at(-1)).toBe(false);

    stop();
  });

  it("should be told of as only shown from the first one until everything is put back, for the project not to be kept with them", () => {
    const trial = openTrial(beginViewTrial);

    expect(hasOnlyShown()).toBe(false);

    trial.show(() => useViewStore.getState().setScreen({ width: 800, height: 600 }));
    vi.advanceTimersToNextFrame();

    expect(hasOnlyShown()).toBe(true);

    const stop = useViewStore.subscribe(() => expect(hasOnlyShown()).toBe(false));

    trial.stop();
    stop();

    expect(hasOnlyShown()).toBe(false);
  });

  it("should put the screen, the zoom, the background and the hover color back, with where the document was looked at from", () => {
    useViewStore.getState().resizeStage({ x: 0, y: 0, width: 1000, height: 700 });

    const { background, camera, hoverColor, screen } = useViewStore.getState();
    const putBack = beginViewTrial();

    useViewStore.getState().setScreen({ width: 800, height: 600 });
    useViewStore.getState().zoomTo(3);
    useViewStore.getState().setBackground({ kind: EBackground.CHECKERBOARD, color: 0xFF });
    useViewStore.getState().setHoverColor(0xFF000080);

    expect(readView()).toEqual({ background, camera, hoverColor, hoverNamed: null, screen });

    putBack();

    expect(useViewStore.getState()).toMatchObject({ background, camera, hoverColor, screen });
    expect(readView()).toMatchObject({ background, camera, hoverColor, screen });
  });

  it("should put the settings back whole", () => {
    const { settings } = useSettingsStore.getState();
    const putBack = beginSettingsTrial();

    useSettingsStore.getState().setCanvas({ nudge: 7 });

    expect(readMenuSettings()).toBe(settings);

    putBack();

    expect(useSettingsStore.getState().settings).toBe(settings);
  });

  describe("of a setting", () => {
    it("should never be the browser's, which every other window goes by", () => {
      useSettingsStore.getState().setEditor({ theme: ETheme.DARK });

      const kept = localStorage.getItem(SETTINGS_STORAGE_KEY);
      const trial = openTrial(beginSettingsTrial);

      trial.show(() => useSettingsStore.getState().setEditor({ theme: ETheme.LIGHT }));
      vi.advanceTimersToNextFrame();

      expect(useSettingsStore.getState().settings.editor.theme).toBe(ETheme.LIGHT);
      expect(localStorage.getItem(SETTINGS_STORAGE_KEY)).toBe(kept);

      trial.stop();

      expect(useSettingsStore.getState().settings.editor.theme).toBe(ETheme.DARK);
      expect(localStorage.getItem(SETTINGS_STORAGE_KEY)).toBe(kept);
    });

    it("should leave alone what is changed meanwhile, here and in another window", () => {
      const trial = openTrial(beginSettingsTrial);
      const show = (): void => {
        trial.show(() => useSettingsStore.getState().setEditor({ theme: ETheme.LIGHT }));
        vi.advanceTimersToNextFrame();
      };

      show();
      useSettingsStore.getState().togglePanel(EPanel.SIDE);

      const { settings } = useSettingsStore.getState();

      expect(settings).toMatchObject({ editor: { theme: ETheme.AUTO }, panels: { side: { collapsed: true } } });
      expect(readMenuSettings()).toBe(settings);

      show();
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(toSettingsRecord({ ...settings, canvas: { ...settings.canvas, nudge: 3 } })));
      useSettingsStore.getState().follow();
      show();
      trial.stop();

      expect(useSettingsStore.getState().settings).toMatchObject({ editor: { theme: ETheme.AUTO }, panels: { side: { collapsed: true } }, canvas: { nudge: 3 } });
    });
  });
});
