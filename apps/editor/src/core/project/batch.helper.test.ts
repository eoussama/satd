import type { TNullable } from "@eoussama/core";

import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { IAskedToast } from "../../test/toasts.ts";
import type { IHandedFile } from "../types/file.type.ts";

import { createDocument, createTextDraw } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAnnounceStore } from "../../state/announce.state.ts";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useImportStore } from "../../state/import.state.ts";
import { usePictureStore } from "../../state/picture.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { FakeFileHandle } from "../../test/file.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { recordToasts } from "../../test/toasts.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EBackground } from "../enums/background.enum.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { ESaveStatus } from "../enums/save-status.enum.ts";
import { isAtStart } from "../start/shown.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { readPicture, writePicture } from "../storage/pictures.helper.ts";
import { readTie } from "../storage/ties.helper.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { findWork } from "../tabs/work.helper.ts";
import { keepProject } from "./autosave.helper.ts";
import { openFiles } from "./batch.helper.ts";
import { serializeFile } from "./content.helper.ts";
import { createProject } from "./project.helper.ts";
import { restoreSession, showStart } from "./session.helper.ts";



let fake: IFakeIndexedDb;
let toasts: Array<IAskedToast> = [];
let stop: () => void = () => {};

/**
 * @description
 * Make the file of a project
 *
 * @param name - What the project is called, which is its id too
 * @param count - How many TextDraws it has
 * @returns The file, as it is handed over
 */
function project(name: string, count: number = 1): IHandedFile {
  const textdraws = Array.from({ length: count }, (_, index) => createTextDraw({ id: `${name}${index}`, name: `${name}${index}` }));

  return { file: new File([serializeFile(createProject(createDocument({ name, textdraws })), name)], `${name}.satd.json`), handle: null };
}

/**
 * @description
 * Make a file that is no project
 *
 * @param name - What it is called
 * @param type - What the browser takes it for
 * @returns The file, as it is handed over
 */
function other(name: string, type: string = ""): IHandedFile {
  return { file: new File(["x"], name, { type }), handle: null };
}

/**
 * @description
 * Make a file of text
 *
 * @param name - What it is called, without its extension
 * @param source - The text
 * @param handle - What writes back to it, nothing unless given
 * @returns The file, as it is handed over
 */
function text(name: string, source: string, handle: TNullable<FakeFileHandle> = null): IHandedFile {
  return { file: new File([source], `${name}.tds`), handle: handle as TNullable<FileSystemFileHandle> };
}

/**
 * @description
 * Read what the toasts said so far
 *
 * @returns What each says, in order
 */
function said(): Array<string> {
  return toasts.map(toast => toast.description);
}

/**
 * @description
 * Read the name of the document being edited
 *
 * @returns What the document is called
 */
function shown(): string {
  return useDocumentStore.getState().history.present.state.name;
}

/**
 * @description
 * Read what the tabs are called, from the first to the last
 *
 * @returns The names
 */
function tabs(): Array<string> {
  return useTabsStore.getState().tabs.map(tab => tab.name);
}

describe("several files at once", () => {
  beforeEach(async () => {
    fake = createFakeIndexedDb();
    vi.stubGlobal("indexedDB", fake.factory);
    vi.stubGlobal("createImageBitmap", vi.fn(async () => ({ width: 640, height: 448 })));
    ({ toasts, stop } = recordToasts());
    await restoreSession();
  });

  afterEach(async () => {
    await keepProject();
    stop();
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should open each project on a tab of its own, tied to its file, with the first on and the others read as they are gone to", async () => {
    await openFiles([project("Hud"), project("Menu", 2), project("Radar", 3)]);

    expect(shown()).toBe("Hud");
    expect(useProjectStore.getState().projects.map(({ name, count }) => [name, count]).toSorted()).toEqual([["Hud", 1], ["Menu", 2], ["Radar", 3]]);
    expect(await readTie("Menu")).toMatchObject([null, { name: "Menu.satd.json" }]);
    expect(tabs()).toEqual(["Hud", "Menu", "Radar"]);
    expect(findWork("Menu")).toBeNull();
    expect(useAnnounceStore.getState().said.at(-1)?.message).toBe("3 projects opened, each on a tab of its own");
    expect(said()).toEqual([]);

    await goToTab("Menu");

    expect(shown()).toBe("Menu");
    expect(useProjectStore.getState().file?.name).toBe("Menu.satd.json");
  });

  it("should make projects of files of text that keep it and are tied to no file, and show the text of the one that is opened", async () => {
    const handle = new FakeFileHandle("bank.tds", "");

    await openFiles([text("bank", "// Mine\na { shadow: 1; }", handle), text("shop", "b { }")]);

    const { id, file, projects } = useProjectStore.getState();

    expect(shown()).toBe("bank");
    expect(useSheetStore.getState().kept).toBe("// Mine\na { shadow: 1; }");
    expect(useSettingsStore.getState().settings.panels.sheet.collapsed).toBe(false);
    expect(file).toBeNull();
    expect(await readTie(id)).toEqual([null, null]);
    expect(projects.map(({ name }) => name).toSorted()).toEqual(["bank", "shop"]);
    expect(tabs()).toEqual(["bank", "shop"]);
  });

  it("should take a .txt file for what is in it: the text of a document, or a script", async () => {
    await openFiles([{ file: new File(["a { font: 2; }"], "message.txt"), handle: null }, { file: new File(["a = TextDrawCreate(1.0, 2.0, \"a\");"], "hud.txt"), handle: null }]);

    expect(shown()).toBe("message");
    expect(useSheetStore.getState().kept).toBe("a { font: 2; }");
    expect(useImportStore.getState().file).toBe("hud.txt");
    expect(useDialogStore.getState().dialog).toBe(EDialog.IMPORT_PAWN);
    expect(said()).toEqual([]);
  });

  it("should go back to the project a file of text made before, for as long as the two are the same", async () => {
    await openFiles([text("bank", "a { shadow: 1; }")]);

    const { id } = useProjectStore.getState();

    await openFiles([project("Hud")]);
    await openFiles([text("bank", "a { shadow: 1; }")]);

    expect(useProjectStore.getState()).toMatchObject({ id, file: null });
    expect(useProjectStore.getState().projects).toHaveLength(2);

    await openFiles([text("bank", "a { shadow: 1; }")]);

    expect(said().at(-1)).toBe("bank is open already, just as bank.tds has it");

    await openFiles([text("bank", "a { shadow: 2; }")]);

    expect(useProjectStore.getState().id).not.toBe(id);
    expect(useProjectStore.getState().projects).toHaveLength(3);
  });

  it("should open no project twice, and leave the tabs of those that are open where they are", async () => {
    await openFiles([project("Hud"), project("Menu")]);
    toasts.length = 0;
    await openFiles([project("Radar"), project("Menu"), project("Hud"), project("Map")]);

    expect(shown()).toBe("Radar");
    expect(useProjectStore.getState().projects).toHaveLength(4);
    expect(tabs()).toEqual(["Hud", "Menu", "Radar", "Map"]);
    expect(said()).toEqual([]);
  });

  it("should not take the user back from the tab they went to while the others were still being opened", async () => {
    await openFiles([project("Hud")]);

    const leave = useTabsStore.subscribe(({ tabs }) => {
      if (tabs.some(({ name }) => name === "Map")) {
        leave();
        void goToTab("Hud");
      }
    });

    await openFiles([project("Radar"), project("Map")]);

    expect(shown()).toBe("Hud");
    expect(tabs()).toEqual(["Hud", "Radar", "Map"]);
  });

  it("should not stop a tab from being gone to that is still being read as the file is open", async () => {
    await openFiles([project("Hud"), project("Menu")]);

    let arrives: Promise<boolean> = Promise.resolve(false);

    // The last the browser writes of it is what it is tied to.
    fake.onWrite = () => {
      if (shown() === "Map" && useProjectStore.getState().projects.some(({ name }) => name === "Map")) {
        fake.onWrite = null;
        arrives = goToTab("Menu");
      }
    };

    await openFiles([project("Map")]);

    expect(await arrives).toBe(true);
    expect(shown()).toBe("Menu");
  });

  it("should ask which goes on of a project that is not as its file has it, and leave the first on whatever is answered", async () => {
    await openFiles([project("Hud"), project("Menu")]);

    const opening = openFiles([project("Radar"), project("Menu", 5), project("Map")]);

    await vi.waitFor(() => expect(useDialogStore.getState().question?.title).toBe("Which Menu do you want to go on with?"));

    useDialogStore.getState().answer(EAnswer.SECOND);
    await opening;

    expect(useProjectStore.getState().projects.find(({ id }) => id === "Menu")?.count).toBe(5);
    expect(tabs()).toEqual(["Hud", "Menu", "Radar", "Map"]);
    expect(shown()).toBe("Radar");
  });

  it("should refuse the ones that are no projects, and open the first that is", async () => {
    await openFiles([other("package.json"), project("Hud"), other("notes.md"), project("Menu")]);

    expect(shown()).toBe("Hud");
    expect(said().filter(text => text.includes("was not opened"))).toHaveLength(2);
    expect(tabs()).toEqual(["Hud", "Menu"]);
  });

  it("should say which of them could not be read, prefabs too, and open the others", async () => {
    const gone = other("Button.tdp");

    vi.spyOn(gone.file, "arrayBuffer").mockRejectedValue(new DOMException("It is gone.", "NotFoundError"));
    await openFiles([gone, project("Hud")]);

    expect(said()[0]).toMatch(/^Button\.tdp could not be read\. /);
    expect(shown()).toBe("Hud");
  });

  it("should open the others all the same when the first is not to be opened", async () => {
    await openFiles([project("Hud")]);
    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "x", name: "X" })));

    const opening = openFiles([project("Hud", 4), project("Menu")]);

    await vi.waitFor(() => expect(useDialogStore.getState().question).not.toBeNull());

    useDialogStore.getState().answer(EAnswer.CANCEL);
    await opening;

    expect(shown()).toBe("Hud");
    expect(tabs()).toEqual(["Hud", "Menu"]);
    expect(useDocumentStore.getState().history.past).toHaveLength(1);
  });

  it("should open those the browser has no room for too, which are in their files and in this window alone, and say so", async () => {
    await openFiles([project("Hud")]);
    fake.full = true;

    await openFiles([project("Radar"), project("Menu")]);

    expect(tabs()).toEqual(["Hud", "Radar", "Menu"]);
    expect(shown()).toBe("Radar");
    expect(findWork("Menu")?.document.history.present.state.textdraws).toHaveLength(1);
    expect(findWork("Menu")?.project).toMatchObject({ status: ESaveStatus.FAILED, file: { name: "Menu.satd.json" } });
    expect(said()).toHaveLength(1);
    expect(said()[0]).toContain("Not saved: the storage of this browser is full. The project is in its file, and nowhere else");

    fake.full = false;
  });

  it("should take a mix of a project, a script and a picture, each for what it is", async () => {
    await openFiles([other("server.png", "image/png"), { file: new File(["new Text:a;"], "hud.pwn"), handle: null }, project("Hud")]);

    expect(shown()).toBe("Hud");
    expect(usePictureStore.getState().picture?.name).toBe("server.png");
    expect((await readPicture("Hud"))[1]?.name).toBe("server.png");
    expect(useViewStore.getState().background.kind).toBe(EBackground.PICTURE);
    expect(useImportStore.getState().file).toBe("hud.pwn");
    expect(useDialogStore.getState().dialog).toBe(EDialog.IMPORT_PAWN);
  });

  it("should take one picture and one script, and say which were left out", async () => {
    await openFiles([other("a.png", "image/png"), other("b.png", "image/png"), other("a.pwn"), other("b.pwn")]);

    expect(usePictureStore.getState().picture?.name).toBe("a.png");
    expect(useImportStore.getState().file).toBe("a.pwn");
    expect(said().at(-1)).toBe("b.png and b.pwn were left out. A project takes one picture, and one script is imported at a time: open them one by one.");
  });

  it("should begin the project under the start page with a picture that is dropped on it", async () => {
    showStart("new");
    await openFiles([other("server.png", "image/png")]);

    expect(useViewStore.getState().background.kind).toBe(EBackground.PICTURE);
    expect([useProjectStore.getState().id, isAtStart()]).toEqual(["new", false]);
  });

  it("should put back what lay behind the TextDraws when a dropped picture is taken back", async () => {
    await openFiles([project("Hud")]);
    await writePicture("Hud", { name: "old.png", type: "image/png", bytes: Uint8Array.from([1]) });
    await openFiles([other("new.png", "image/png")]);

    expect(said().at(-1)).toBe("new.png lies behind the TextDraws now");
    expect((await readPicture("Hud"))[1]?.name).toBe("new.png");

    toasts.at(-1)?.actionProps?.onClick();
    await vi.waitFor(async () => expect((await readPicture("Hud"))[1]?.name).toBe("old.png"));

    expect(useViewStore.getState().background.kind).toBe(EBackground.BLACK);
  });

  it("should not lay the project that is open over a picture that came with one that was not opened", async () => {
    await openFiles([other("server.png", "image/png"), other("broken.satd.json")]);

    expect(usePictureStore.getState().picture).toBeNull();
    expect(said().at(-1)).toContain("server.png was left out.");
  });

  it("should do nothing for no file", async () => {
    await openFiles([]);

    expect(shown()).toBe("Untitled");
    expect(toasts).toEqual([]);
  });
});
