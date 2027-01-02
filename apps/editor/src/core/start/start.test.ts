import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { TAnswer } from "../enums/answer.enum.ts";

import { createDocument, createTextDraw } from "@satd/model";
import { EPawnTarget } from "@satd/pawn";
import { TEMPLATES } from "@satd/template";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { recordToasts } from "../../test/toasts.ts";
import { listProjectActions } from "../command-menu/project.helper.ts";
import { canRun, findCommand, runCommand } from "../commands/command.helper.ts";
import { PALETTES_PART } from "../consts/part.const.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EBackground } from "../enums/background.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { ESaveStatus } from "../enums/save-status.enum.ts";
import { listPlain, listTemplates } from "../project/kind.helper.ts";
import { restoreSession, showStart, startProject } from "../project/session.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { readPicture, writePicture } from "../storage/pictures.helper.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { parseTabs, readTabs } from "../tabs/record.helper.ts";
import { isUntouched } from "../tabs/show.helper.ts";
import { renameTab } from "../tabs/strip.helper.ts";
import { beginEmpty, leaveStart, watchStart } from "./leave.helper.ts";
import { beginOwn, removeTemplate, renameTemplate, saveAsTemplate } from "./own.helper.ts";
import { removeSavedPalette, renameSavedPalette } from "./palette.helper.ts";
import { getTemplatePicture } from "./picture.helper.ts";
import { isAtStart } from "./shown.helper.ts";
import { beginTemplate } from "./template.helper.ts";



const [LOGIN] = TEMPLATES;

/**
 * @description
 * Read the document of the project that is on
 *
 * @returns What it is called and how many TextDraws it has
 */
function read(): readonly [name: string, count: number] {
  const { name, textdraws } = useDocumentStore.getState().history.present.state;

  return [name, textdraws.length];
}

/**
 * @description
 * Put a TextDraw in the project that is on
 */
function add(): void {
  useDocumentStore.getState().change("Add", document => addTextDraw(document, createTextDraw({ id: "a", name: "A" })));
}

/**
 * @description
 * Answer whatever is asked next
 *
 * @param given - The answer
 * @returns What is asked with, for what it was asked
 */
function answer(given: TAnswer): ReturnType<typeof vi.fn> {
  const ask = vi.fn(async () => Promise.resolve(given));

  useDialogStore.setState({ ask });

  return ask;
}

describe("the start page", () => {
  let fake: IFakeIndexedDb;
  const { ask } = useDialogStore.getState();

  beforeEach(() => {
    fake = createFakeIndexedDb();
    vi.stubGlobal("indexedDB", fake.factory);
  });

  afterEach(() => {
    closeDatabase();
    useDialogStore.setState({ ask });
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe("when it shows", () => {
    it("should be what a new tab has, on a project that is as new as ever", () => {
      startProject("one");
      add();
      runCommand(ECommand.NEW_PROJECT);

      expect(isAtStart()).toBe(true);
      expect(isUntouched()).toBe(true);
      expect(useTabsStore.getState().tabs).toHaveLength(2);

      // Another one is not needed while it shows.
      runCommand(ECommand.NEW_PROJECT);

      expect(useTabsStore.getState().tabs).toHaveLength(2);
      expect(isAtStart()).toBe(true);
    });

    it("should be what a browser begins with that keeps nothing, and not one in which an empty project was open", async () => {
      await restoreSession();

      expect(isAtStart()).toBe(true);

      beginEmpty();

      expect(readTabs().tabs).toMatchObject([{ isNew: true }]);
      expect(readTabs().tabs[0]).not.toHaveProperty("isStart");

      await restoreSession();

      expect(isAtStart()).toBe(false);
    });

    it("should be there again after a reload", async () => {
      await restoreSession();
      await restoreSession();

      expect(isAtStart()).toBe(true);
    });

    it("should be there still once one comes back from another tab, and have no name to be typed over", async () => {
      startProject("one");
      add();
      runCommand(ECommand.NEW_PROJECT);

      const { id } = useProjectStore.getState();

      await goToTab("one");

      expect(isAtStart()).toBe(false);

      await goToTab(id);

      expect([useProjectStore.getState().id, isAtStart()]).toEqual([id, true]);

      await renameTab(id);

      expect(useTabsStore.getState().renaming).toBe(false);
      expect(listProjectActions().map(({ problem }) => problem)).toEqual(["Begin a project first", "Begin a project first", undefined]);
    });

    it("should be read only of a tab whose project is new", () => {
      const tab = { id: "a", name: "A", isAway: false, isBehind: false, isPinned: false, isStart: true };

      expect(parseTabs({ tabs: [{ ...tab, isNew: true }, { ...tab, id: "b", isNew: false }] })?.tabs.map(({ isStart }) => isStart)).toEqual([true, undefined]);
    });
  });

  describe("what goes on while it shows", () => {
    it("should be what begins a project or is of the editor as a whole, and nothing that is done to a project", () => {
      showStart("one");

      const can = (id: typeof ECommand[keyof typeof ECommand]): boolean => canRun(findCommand(id)!);

      expect([ECommand.OPEN_FILE, ECommand.IMPORT_PAWN, ECommand.PASTE, ECommand.SETTINGS, ECommand.COMMAND_MENU, ECommand.THEME_DARK].map(can)).toEqual([true, true, true, true, true, true]);
      expect([ECommand.NEW_BOX, ECommand.PREVIEW, ECommand.SAVE_FILE, ECommand.EXPORT_PAWN, ECommand.TOGGLE_SIDE, ECommand.ZOOM_IN, ECommand.SAVE_AS_TEMPLATE].map(can)).toEqual([false, false, false, false, false, false, false]);

      beginEmpty();

      expect([ECommand.NEW_BOX, ECommand.PREVIEW, ECommand.EXPORT_PAWN].map(can)).toEqual([true, true, true]);
    });

    it("should end as soon as anything is in the project under it", () => {
      const stop = watchStart();

      showStart("one");
      useViewStore.getState().setScreen({ width: 1366, height: 768 });

      expect(isAtStart()).toBe(true);

      add();

      expect(isAtStart()).toBe(false);

      stop();
      leaveStart();
    });
  });

  describe("a template", () => {
    it("should begin the project of its tab under a name, in a color, over its picture and with its code ready", async () => {
      showStart("one");

      const color = LOGIN!.colors[1]!;

      await expect(beginTemplate(LOGIN!, { name: "My login", color, target: EPawnTarget.SAMP })).resolves.toBe(true);

      const { present } = useDocumentStore.getState().history;

      expect(read()).toEqual(["My login", 39]);
      expect(useProjectStore.getState().id).toBe("one");
      expect(isAtStart()).toBe(false);
      expect(present.state.palettes).toHaveLength(1);
      expect(present.state.palettes[0]!.colors.find(({ name }) => name === "accent")!.color).toBe(color);
      expect(useExportStore.getState().settings.pawn).toMatchObject({ target: EPawnTarget.SAMP, functions: true, functionName: "Login", gamemode: true });
      expect(useViewStore.getState().background.scene).toBe("san-fierro");
      expect(useProjectStore.getState().projects.map(({ name }) => name)).toEqual(["My login"]);
    });

    it("should not take the place of what was begun while it was on its way", async () => {
      showStart("one");

      const begun = beginTemplate(LOGIN!, { name: "My login", color: LOGIN!.colors[0], target: EPawnTarget.SAMP });

      beginEmpty();
      add();

      await expect(begun).resolves.toBe(false);

      expect(read()).toEqual(["Untitled", 1]);
      expect(useProjectStore.getState().projects).toEqual([]);
    });

    it("should be there to work on where the browser has no room for it, and say so", async () => {
      const { stop, toasts } = recordToasts();

      fake.full = true;
      showStart("one");

      await expect(beginTemplate(LOGIN!, { name: "My login", color: LOGIN!.colors[0], target: EPawnTarget.SAMP })).resolves.toBe(true);

      stop();

      expect(read()).toEqual(["My login", 39]);
      expect(useProjectStore.getState().status).toBe(ESaveStatus.FAILED);
      expect(toasts).toHaveLength(1);
    });

    it("should have a palette of its own each time, so that two projects change apart", async () => {
      const ids: Array<string> = [];

      for (const id of ["one", "two"]) {
        showStart(id);
        await beginTemplate(LOGIN!, { name: id, color: LOGIN!.colors[0], target: EPawnTarget.OPEN_MP });
        ids.push(useDocumentStore.getState().history.present.state.palettes[0]!.id);
      }

      expect(new Set(ids).size).toBe(2);
    });

    it("should have a picture for each color", () => {
      expect(LOGIN!.colors.map(color => getTemplatePicture(LOGIN!, color))).toEqual(["./templates/login-1.webp", "./templates/login-2.webp", "./templates/login-3.webp"]);
    });
  });

  describe("a template of one's own", () => {
    /**
     * @description
     * List the templates of the browser
     *
     * @returns What the lists show of them
     */
    const list = (): ReturnType<typeof listTemplates> => listTemplates(useProjectStore.getState().projects);

    /**
     * @description
     * Save a project with one TextDraw as a template
     *
     * @param name - What it is called
     * @returns A promise that settles once it is saved
     */
    const save = async (name: string): Promise<void> => {
      startProject();
      useDocumentStore.getState().open(createDocument({ name, textdraws: [createTextDraw({ id: "a", name: "A" })] }));
      await saveAsTemplate();
    };

    it("should be kept beside the projects, and be none of them", async () => {
      const { stop, toasts } = recordToasts();

      await save("Talk");
      stop();

      expect(list()).toMatchObject([{ name: "Talk", count: 1, isTemplate: true }]);
      expect(listPlain(useProjectStore.getState().projects)).toEqual([]);
      expect(JSON.stringify(toasts)).toContain("Talk is a template now");
    });

    it("should begin a project that goes its own way", async () => {
      await save("Talk");
      showStart("one");

      await expect(beginOwn(list()[0]!)).resolves.toBe(true);

      expect(read()).toEqual(["Talk", 1]);
      expect(useProjectStore.getState().id).toBe("one");
      expect(list()).toHaveLength(1);
      expect(listPlain(useProjectStore.getState().projects).map(({ id }) => id)).toEqual(["one"]);
    });

    it("should be replaced by one that is called the same only once that was asked", async () => {
      await save("Talk");

      const [before] = list();

      answer(EAnswer.CANCEL);
      await save("Talk");

      expect(list()).toEqual([before]);

      const asked = answer(EAnswer.CONFIRM);

      await save("Talk");

      expect(asked).toHaveBeenCalledWith(expect.objectContaining({ title: "Replace the template Talk?" }));
      expect(list().map(({ id }) => id)).toEqual([before!.id]);
    });

    it("should have the picture of the project it is saved from, and not that of the one whose place it takes", async () => {
      const picture = { name: "server.png", type: "image/png", bytes: Uint8Array.from([1]) };

      startProject();
      await writePicture(useProjectStore.getState().id, picture);
      useDocumentStore.getState().open(createDocument({ name: "Talk", textdraws: [createTextDraw({ id: "a", name: "A" })] }));
      await saveAsTemplate();

      const { id } = list()[0]!;

      expect((await readPicture(id))[1]?.name).toBe("server.png");

      answer(EAnswer.CONFIRM);
      await save("Talk");

      expect(list().map(template => template.id)).toEqual([id]);
      expect((await readPicture(id))[1]).toBeNull();
    });

    it("should begin the first of two that are asked for at once, over its own picture", async () => {
      const keep = async (name: string): Promise<void> => {
        startProject();
        await writePicture(useProjectStore.getState().id, { name: `${name}.png`, type: "image/png", bytes: Uint8Array.from([1]) });
        useDocumentStore.getState().open(createDocument({ name, textdraws: [createTextDraw({ id: "a", name: "A" })] }));
        useViewStore.getState().setBackground({ ...useViewStore.getState().background, kind: EBackground.PICTURE });
        await saveAsTemplate();
      };

      await keep("Talk");
      await keep("Shop");
      showStart("one");

      const [talk, shop] = ["Talk", "Shop"].map(name => list().find(template => template.name === name)!);

      expect(await Promise.all([beginOwn(talk!), beginOwn(shop!)])).toEqual([true, false]);
      expect(read()[0]).toBe("Talk");
      expect((await readPicture("one"))[1]?.name).toBe("Talk.png");
    });

    it("should have a number behind a name another one has, which would be replaced by it otherwise", async () => {
      await save("Talk");
      await save("Shop");
      await renameTemplate(list().find(({ name }) => name === "Shop")!, "Talk");

      expect(list().map(({ name }) => name).toSorted()).toEqual(["Talk", "Talk 2"]);
    });

    it("should take another name, and keep the one it has for none", async () => {
      await save("Talk");
      await renameTemplate(list()[0]!, "  ");

      expect(list()[0]!.name).toBe("Talk");

      await renameTemplate(list()[0]!, " Mechanic ");

      expect(list().map(({ name }) => name)).toEqual(["Mechanic"]);

      showStart("one");
      await beginOwn(list()[0]!);

      expect(read()[0]).toBe("Mechanic");
    });

    it("should be deleted only after a question", async () => {
      await save("Talk");
      answer(EAnswer.CANCEL);
      await removeTemplate(list()[0]!);

      expect(list()).toHaveLength(1);

      answer(EAnswer.CONFIRM);
      await removeTemplate(list()[0]!);

      expect(list()).toEqual([]);
    });
  });

  describe("a palette of every project", () => {
    beforeEach(async () => {
      await PALETTES_PART.load();
      usePaletteStore.setState({ palettes: [{ id: "p", name: "Night", colors: [] }] });
      showStart("one");
    });

    it("should be renamed with the project under the page as new as it was", () => {
      const stop = watchStart();

      renameSavedPalette(usePaletteStore.getState().palettes[0]!, "Day");

      expect(usePaletteStore.getState().palettes.map(({ name }) => name)).toEqual(["Day"]);
      expect(isAtStart()).toBe(true);
      expect(isUntouched()).toBe(true);

      stop();
    });

    it("should be deleted only after a question", async () => {
      answer(EAnswer.CANCEL);
      await removeSavedPalette(usePaletteStore.getState().palettes[0]!);

      expect(usePaletteStore.getState().palettes).toHaveLength(1);

      answer(EAnswer.CONFIRM);
      await removeSavedPalette(usePaletteStore.getState().palettes[0]!);

      expect(usePaletteStore.getState().palettes).toEqual([]);
      expect(isUntouched()).toBe(true);
    });
  });
});
