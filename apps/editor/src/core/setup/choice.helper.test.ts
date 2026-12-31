import type { IHudSettings } from "../types/settings.type.ts";

import { EHudPart } from "@satd/hud";
import { createDocument, createTextDraw } from "@satd/model";
import { EPawnTarget } from "@satd/pawn";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { readTabNames } from "../../test/tabs.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { DEFAULT_BACKGROUND } from "../consts/background.const.ts";
import { EBackground } from "../enums/background.enum.ts";
import { hasUnkeptChanges } from "../project/autosave.helper.ts";
import { createProject } from "../project/project.helper.ts";
import { showProject, startProject } from "../project/session.helper.ts";
import { isUntouched } from "../tabs/show.helper.ts";
import { isGameHudShown, setNewProjects, showGameHud } from "./choice.helper.ts";



/**
 * @description
 * A picture of San Andreas behind new projects
 */
const DESERT = { ...DEFAULT_BACKGROUND, kind: EBackground.PICTURE, scene: "desert" };

describe("what is chosen in the setup", () => {
  describe("what new projects start with", () => {
    beforeEach(() => startProject("one"));

    it("should be a setting, and what the project has that nobody touched, which stays that one", () => {
      setNewProjects({ server: EPawnTarget.SAMP });
      setNewProjects({ background: DESERT });

      expect(useSettingsStore.getState().settings.editor).toMatchObject({ server: EPawnTarget.SAMP, background: DESERT });
      expect(useExportStore.getState().settings.pawn.target).toBe(EPawnTarget.SAMP);
      expect(useViewStore.getState().background).toMatchObject({ kind: EBackground.PICTURE, scene: "desert" });
      expect(useProjectStore.getState().id).toBe("one");
      expect(readTabNames()).toEqual(["Untitled"]);
      expect(isUntouched()).toBe(true);
      expect(hasUnkeptChanges()).toBe(false);

      setNewProjects({ background: DEFAULT_BACKGROUND });

      expect(useViewStore.getState().background.kind).toBe(EBackground.BLACK);
      expect(isUntouched()).toBe(true);
    });

    it("should leave a project with work in it its own", () => {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A" })));
      setNewProjects({ server: EPawnTarget.SAMP, background: DESERT });

      expect(useSettingsStore.getState().settings.editor).toMatchObject({ server: EPawnTarget.SAMP, background: DESERT });
      expect(useExportStore.getState().settings.pawn.target).toBe(EPawnTarget.OPEN_MP);
      expect(useViewStore.getState().background.kind).toBe(EBackground.BLACK);
      expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(1);
    });

    it("should leave a project that was opened its own", () => {
      showProject("two", createProject(createDocument({ name: "Shop", textdraws: [createTextDraw({ id: "a", name: "A" })] })));
      setNewProjects({ server: EPawnTarget.SAMP });

      expect(useProjectStore.getState().id).toBe("two");
      expect(useExportStore.getState().settings.pawn.target).toBe(EPawnTarget.OPEN_MP);
    });
  });

  describe("the HUD of the game", () => {
    /**
     * @description
     * Read what shows
     *
     * @returns What of the HUD and of SA-MP shows
     */
    function read(): IHudSettings {
      return useSettingsStore.getState().settings.hud;
    }

    it("should be its six parts together, and leave the chat and the list of kills alone", () => {
      const { CHAT, KILLS, ...game } = EHudPart;

      showGameHud(true);

      expect(Object.values(game).map(part => read().parts[part])).toEqual([true, true, true, true, true, true]);
      expect([CHAT, KILLS].map(part => read().parts[part])).toEqual([false, false]);

      useSettingsStore.getState().setHud({ parts: { ...read().parts, [CHAT]: true, [KILLS]: true } });
      showGameHud(false);

      expect(Object.values(game).some(part => read().parts[part])).toBe(false);
      expect([CHAT, KILLS].map(part => read().parts[part])).toEqual([true, true]);
      expect(isGameHudShown(read())).toBe(false);
    });

    it("should be on while any of it shows", () => {
      expect(isGameHudShown(read())).toBe(false);

      useSettingsStore.getState().setHud({ parts: { ...read().parts, [EHudPart.CLOCK]: true } });

      expect(isGameHudShown(read())).toBe(true);
    });
  });
});
