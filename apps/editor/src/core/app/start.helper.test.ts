import type { IPart } from "../types/part.type.ts";

import { EHudPart } from "@satd/hud";
import { createDocument, createTextDraw, EFont } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useHelpStore } from "../../state/help.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { TEST_REPORT } from "../../test/report.ts";
import { START_WAIT } from "../consts/loading.const.ts";
import { PARTS } from "../consts/part.const.ts";
import * as parts from "../consts/part.const.ts";
import { PROJECT_STORAGE_KEY } from "../consts/storage-prefix.const.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { ESheetTab } from "../enums/sheet-tab.enum.ts";
import { restoreGame } from "../game/game.helper.ts";
import { showHudPart } from "../hud/parts.helper.ts";
import { showSheet } from "../panel/sheet.helper.ts";
import { restoreSession } from "../project/session.helper.ts";
import { prepareEditor } from "./start.helper.ts";



let loaded: Array<string>;

vi.mock("../game/game.helper.ts", () => ({ restoreGame: vi.fn(async () => {}) }));
vi.mock("../project/session.helper.ts", () => ({ restoreSession: vi.fn(async () => {}) }));

/**
 * @description
 * Tell what a part is called among those there are
 *
 * @param part - The part
 * @returns Its name
 */
function nameOf(part: IPart<object>): string {
  return Object.entries(parts).find(([, other]) => other === part)?.[0] ?? "";
}

describe("the editor before it shows", () => {
  beforeEach(() => {
    loaded = [];
    // The browser was used with the editor before.
    localStorage.setItem(PROJECT_STORAGE_KEY, "\"one\"");

    for (const part of PARTS) {
      vi.spyOn(part, "load").mockImplementation(async () => {
        loaded.push(nameOf(part));

        return [null, {}];
      });
    }
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("should load no part of itself but what goes by what is done first for an empty document, no game and no panel of the text", async () => {
    await prepareEditor();

    expect(loaded).toEqual(["ISSUES_PART", "ANNOUNCE_PART", "SELECTION_PART"]);
  });

  it("should have what draws the game view once the game is back, and the names of the models once the project is", async () => {
    vi.mocked(restoreGame).mockImplementationOnce(async () => useGameStore.getState().take(TEST_REPORT));
    vi.mocked(restoreSession).mockImplementationOnce(async () => {
      useDocumentStore.getState().open(createDocument({ name: "Bank", textdraws: [createTextDraw({ id: "a", name: "a", font: EFont.PREVIEW })] }));
    });

    await prepareEditor();

    expect(loaded).toEqual(["ISSUES_PART", "ANNOUNCE_PART", "SELECTION_PART", "GAME_VIEW_PART", "CATALOG_PART"]);
  });

  it("should have what paints the HUD where any of it was left on", async () => {
    showHudPart(EHudPart.CHAT, true);
    await prepareEditor();

    expect(loaded).toEqual(["ISSUES_PART", "ANNOUNCE_PART", "SELECTION_PART", "HUD_PART"]);
  });

  it("should have the templates where the start page shows, and nothing of a project, and the help over either where it was left open", async () => {
    const { id } = useProjectStore.getState();

    useTabsStore.setState({ tabs: [{ id, name: "", work: null, isBehind: false, isAway: false, isPinned: false, isNew: true, isStart: true }] });
    showHudPart(EHudPart.CHAT, true);
    await prepareEditor();

    expect(loaded).toEqual(["ANNOUNCE_PART", "TEMPLATES_PART"]);

    loaded.length = 0;
    useHelpStore.setState({ isOpen: true });
    await prepareEditor();

    expect(loaded).toEqual(["ANNOUNCE_PART", "TEMPLATES_PART", "HELP_PART"]);
  });

  it("should have the field of the tab the panel of the text was left on", async () => {
    showSheet(ESheetTab.TEXT);
    await prepareEditor();

    expect(loaded).toEqual(["ISSUES_PART", "ANNOUNCE_PART", "SELECTION_PART", "ENGINE_PART", "TEXT_PART"]);

    loaded.length = 0;
    useSettingsStore.getState().setEditor({ sheetTab: ESheetTab.PAWN });
    await prepareEditor();

    expect(loaded).toEqual(["ISSUES_PART", "ANNOUNCE_PART", "SELECTION_PART", "SCRIPT_PART"]);
  });

  it("should not wait for a game that does not come back, and wait for the project however long it takes", async () => {
    let arrive: () => void = () => {};
    let isReady = false;

    vi.useFakeTimers();
    vi.mocked(restoreGame).mockReturnValueOnce(new Promise(() => {}));
    vi.mocked(restoreSession).mockReturnValueOnce(new Promise(resolve => void (arrive = resolve)));
    void prepareEditor().then(() => void (isReady = true));

    await vi.advanceTimersByTimeAsync(START_WAIT * 2);

    expect(isReady).toBe(false);

    arrive();
    await vi.advanceTimersByTimeAsync(0);

    expect(isReady).toBe(true);
  });

  describe("in a browser it was never used in", () => {
    beforeEach(() => localStorage.clear());

    it("should have the setup open, which it tells before anything of it is kept there", async () => {
      vi.mocked(restoreSession).mockImplementationOnce(async () => localStorage.setItem(PROJECT_STORAGE_KEY, "\"one\""));
      await prepareEditor();

      // The start page and the tour come right after it.
      expect(loaded).toEqual(["SETUP_PART", "TEMPLATES_PART", "TOUR_PART"]);
      expect(useDialogStore.getState().dialog).toBe(EDialog.SETUP);
    });

    it("should not wait for a setup that takes long to load, and open it over an editor nobody did anything in yet", async () => {
      let arrive: () => void = () => {};
      let isReady = false;

      vi.useFakeTimers();
      vi.spyOn(parts.SETUP_PART, "load").mockReturnValueOnce(new Promise((resolve) => {
        arrive = () => resolve([null, { default: vi.fn() }]);
      }));
      void prepareEditor().then(() => void (isReady = true));
      await vi.advanceTimersByTimeAsync(START_WAIT);

      expect(isReady).toBe(true);
      expect(useDialogStore.getState().dialog).toBeNull();

      arrive();
      await vi.advanceTimersByTimeAsync(0);

      expect(useDialogStore.getState().dialog).toBe(EDialog.SETUP);
    });
  });
});
