import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { IAskedToast } from "../../test/toasts.ts";

import { createDocument, createTextDraw } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { createDrop, FakeFileHandle } from "../../test/file.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { recordToasts } from "../../test/toasts.ts";
import { OPENING_PART } from "../consts/part.const.ts";
import { EPartFailure } from "../enums/part-failure.enum.ts";
import { PartError } from "../errors/part.error.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { readTie } from "../storage/ties.helper.ts";
import { keepProject } from "./autosave.helper.ts";
import { serializeFile } from "./content.helper.ts";
import { openDroppedFiles, openLaunchedFiles } from "./handed.helper.ts";
import { createProject } from "./project.helper.ts";
import { restoreSession } from "./session.helper.ts";



let fake: IFakeIndexedDb;
let toasts: Array<IAskedToast> = [];
let stop: () => void = () => {};

/**
 * @description
 * Make the file of a project with one TextDraw
 *
 * @param name - What the project is called, which is its id too
 * @returns The file
 */
function project(name: string): File {
  return new File([serializeFile(createProject(createDocument({ name, textdraws: [createTextDraw({ id: name, name })] })), name)], `${name}.satd.json`);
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

describe("files that are handed over", () => {
  beforeEach(async () => {
    fake = createFakeIndexedDb();
    vi.stubGlobal("indexedDB", fake.factory);
    ({ toasts, stop } = recordToasts());
    await restoreSession();
  });

  afterEach(async () => {
    await keepProject();
    stop();
    closeDatabase();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("should open those the editor is launched with, and say which could not be read", async () => {
    const [hud, menu, gone] = await Promise.all(["Hud", "Menu", "Gone"].map(async name => new FakeFileHandle(`${name}.satd.json`, await project(name).text())));

    if (gone !== undefined) {
      gone.refused = new Error("It is gone.");
    }

    await openLaunchedFiles([hud, gone, menu].flatMap(file => file === undefined ? [] : [file.asHandle()]));

    expect(shown()).toBe("Hud");
    expect(useProjectStore.getState().file?.handle).toBe(hud);
    expect((await readTie("Menu"))[1]?.handle).toBe(menu);
    expect(toasts[0]?.description).toBe("Gone.satd.json could not be read. It is gone.");
  });

  it("should leave out of a drop what is read elsewhere", async () => {
    await openDroppedFiles(await createDrop([new File(["x"], "fonts.txd"), project("Hud")]), name => name.endsWith(".txd"));

    expect(shown()).toBe("Hud");
    expect(toasts).toEqual([]);
  });

  it("should ask for nothing where there is no file", async () => {
    const load = vi.spyOn(OPENING_PART, "load");

    await openLaunchedFiles([]);
    await openDroppedFiles(await createDrop([new File(["x"], "fonts.txd")]), () => true);

    expect(load).not.toHaveBeenCalled();
    expect(shown()).toBe("Untitled");
    expect(toasts).toEqual([]);
  });

  it("should say so when what opens them cannot be loaded, and open the very same once it can", async () => {
    vi.spyOn(OPENING_PART, "load").mockResolvedValueOnce([new PartError(EPartFailure.UNREACHED), null]);

    await openDroppedFiles(await createDrop([project("Hud")]), () => false);

    expect(shown()).toBe("Untitled");
    expect(toasts.map(toast => toast.description)).toEqual([expect.stringContaining("What opens files could not be loaded.")]);

    toasts[0]?.actionProps?.onClick();

    await vi.waitFor(() => expect(shown()).toBe("Hud"));
  });
});
