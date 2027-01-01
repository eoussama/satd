import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import html from "../../../index.html?raw";
import manifest from "../../../public/site.webmanifest?raw";
import { useLookStore } from "../../state/look.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { readToken } from "../../test/contrast.ts";
import { giveSystem } from "../../test/system.ts";
import { DEFAULT_SETTINGS } from "../consts/settings.const.ts";
import { SETTINGS_STORAGE_KEY } from "../consts/storage-prefix.const.ts";
import { ELook } from "../enums/look.enum.ts";
import { ETheme } from "../enums/theme.enum.ts";
import { readSettings, toSettingsRecord } from "../settings/settings.helper.ts";
import { readStorage } from "../storage/storage.helper.ts";
import { showLook, toLook, watchLook } from "./look.helper.ts";



const root = document.documentElement;

/**
 * @description
 * Choose a theme in the settings
 *
 * @param theme - The theme
 */
function choose(theme: (typeof ETheme)[keyof typeof ETheme]): void {
  useSettingsStore.getState().setEditor({ theme });
}

describe("the look", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    root.removeAttribute("data-look");
    root.removeAttribute("style");
    document.head.replaceChildren();
  });

  it("should be the one that is asked for, or the one of the system", () => {
    expect(toLook(ETheme.DARK, true)).toBe(ELook.DARK);
    expect(toLook(ETheme.LIGHT, false)).toBe(ELook.LIGHT);
    expect(toLook(ETheme.AUTO, true)).toBe(ELook.LIGHT);
    expect(toLook(ETheme.AUTO, false)).toBe(ELook.DARK);
  });

  describe("on the page", () => {
    it("should be said on its root, which the style sheet goes by", () => {
      showLook(ELook.LIGHT);

      expect(root.dataset.look).toBe("light");
    });

    it("should give the bar of the browser the color of the bars of the editor", () => {
      document.head.innerHTML = "<meta name=\"theme-color\" content=\"#000000\">";
      root.style.setProperty("--panel", " #f7f8fc ");
      showLook(ELook.LIGHT);

      expect(document.querySelector("meta")?.content).toBe("#f7f8fc");
    });

    it("should let nothing fade while it changes, and everything again once it has", () => {
      const seen: Array<boolean> = [];

      vi.stubGlobal("getComputedStyle", () => {
        seen.push(root.dataset.look === "light" && "switching" in root.dataset);

        return { getPropertyValue: () => "" };
      });
      document.head.innerHTML = "<meta name=\"theme-color\">";
      showLook(ELook.LIGHT);

      expect(seen).toEqual([true]);
      expect("switching" in root.dataset).toBe(false);
    });
  });

  describe("on a page that has just begun to load, where index.html gives it", () => {
    const [, script = ""] = /<script>([\s\S]*?)<\/script>/.exec(html) ?? [];

    /**
     * @description
     * Load the head of the page, up to its script, in a browser that kept something
     *
     * @param kept - What the browser kept of the settings, or null for nothing
     * @param isSystemLight - Whether the system is light
     * @returns The look the page has then, and the color it gives the bar of the browser
     */
    const load = (kept: string | null, isSystemLight: boolean): readonly [look: string | undefined, bar: string | undefined] => {
      root.removeAttribute("data-look");
      document.head.innerHTML = /<meta name="theme-color"[^>]*>/.exec(html)?.[0] ?? "";
      localStorage.clear();

      if (kept !== null) {
        localStorage.setItem(SETTINGS_STORAGE_KEY, kept);
      }

      giveSystem(isSystemLight);
      // The script is run as the page runs it: as text of its own, with nothing of the editor within its reach.
      // eslint-disable-next-line no-new-func
      new Function(script)();

      return [root.dataset.look, document.querySelector("meta")?.content];
    };

    it("should be the one the editor then finds in the same settings, whatever was kept", () => {
      const kept = [
        null,
        "",
        "null",
        "{",
        "[]",
        JSON.stringify({ version: 1 }),
        JSON.stringify({ version: 2, editor: { theme: "light" } }),
        JSON.stringify({ version: 1, editor: null }),
        JSON.stringify({ version: 1, editor: { theme: 1 } }),
        ...Object.values(ETheme).map(theme => JSON.stringify(toSettingsRecord({ ...DEFAULT_SETTINGS, editor: { ...DEFAULT_SETTINGS.editor, theme } }))),
      ];

      for (const text of kept) {
        for (const isSystemLight of [true, false]) {
          const [look] = load(text, isSystemLight);

          expect(look, `${text}, on a ${isSystemLight ? "light" : "dark"} system`).toBe(toLook(readStorage(SETTINGS_STORAGE_KEY, readSettings).editor.theme, isSystemLight));
        }
      }
    });

    it("should go by the system in a browser that keeps nothing", () => {
      vi.stubGlobal("localStorage", undefined);
      giveSystem(true);
      document.head.innerHTML = "<meta name=\"theme-color\">";
      // eslint-disable-next-line no-new-func
      new Function(script)();

      expect(root.dataset.look).toBe("light");
    });

    it("should give the bar of the browser the color the bars of the editor have in that look", () => {
      expect(load(null, false)).toEqual(["dark", readToken("dark", "panel")]);
      expect(load(null, true)).toEqual(["light", readToken("light", "panel")]);
    });

    it("should have the one color the manifest gives the window of the installed editor before the page is there", () => {
      const { background_color: background, theme_color: bar } = JSON.parse(manifest) as Record<string, string>;

      expect([background, bar]).toEqual([readToken("dark", "background"), readToken("dark", "panel")]);
    });
  });

  describe("while it is watched", () => {
    let stop = (): void => {};

    beforeEach(() => {
      stop = () => {};
    });

    afterEach(() => stop());

    it("should be the one of the system to begin with, and go along with it", () => {
      const system = giveSystem(true);

      stop = watchLook();
      expect(root.dataset.look).toBe("light");
      expect(useLookStore.getState().look).toBe(ELook.LIGHT);

      system.turn(false);
      expect(root.dataset.look).toBe("dark");
      expect(useLookStore.getState().look).toBe(ELook.DARK);
    });

    it("should be the one that was asked for, whatever the system does", () => {
      const system = giveSystem(false);

      stop = watchLook();
      choose(ETheme.LIGHT);
      expect(root.dataset.look).toBe("light");

      system.turn(true);
      system.turn(false);
      expect(root.dataset.look).toBe("light");

      choose(ETheme.DARK);
      system.turn(true);
      expect(root.dataset.look).toBe("dark");

      choose(ETheme.AUTO);
      expect(root.dataset.look).toBe("light");
    });

    it("should follow what another window of the editor kept", () => {
      giveSystem(false);
      stop = watchLook();
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ version: 1, editor: { theme: "light" } }));
      useSettingsStore.getState().follow();

      expect(root.dataset.look).toBe("light");
    });

    it("should tell the store once the page has it", () => {
      const seen: Array<string | undefined> = [];

      giveSystem(false);
      stop = watchLook();

      const unsubscribe = useLookStore.subscribe(() => seen.push(root.dataset.look));

      choose(ETheme.LIGHT);
      unsubscribe();

      expect(seen).toEqual(["light"]);
    });

    it("should leave a page that has the look already as it is, and a setting that is not about it alone", () => {
      const styles = vi.fn(() => ({ getPropertyValue: () => "" }));

      giveSystem(true);
      root.dataset.look = "light";
      document.head.innerHTML = "<meta name=\"theme-color\">";
      vi.stubGlobal("getComputedStyle", styles);
      stop = watchLook();
      useSettingsStore.getState().setEditor({ showIgnored: true });

      expect(styles).not.toHaveBeenCalled();
      expect(useLookStore.getState().look).toBe(ELook.LIGHT);
    });

    it("should stay as it is once it is no longer watched", () => {
      const system = giveSystem(true);

      watchLook()();
      system.turn(false);
      choose(ETheme.DARK);

      expect(root.dataset.look).toBe("light");
      expect(system.countListeners()).toBe(0);
    });
  });
});
