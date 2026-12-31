import type { IFakeIndexedDb } from "../../test/indexeddb.ts";

import { createDocument } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { NEW_PICTURE_ID } from "../consts/background.const.ts";
import { createProject } from "../project/project.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { writePicture } from "../storage/pictures.helper.ts";
import { toProjectRecord, writeProject } from "../storage/projects.helper.ts";
import { surveyStorage } from "./survey.helper.ts";



const HUD = createProject(createDocument({ name: "Hud" }));

let fake: IFakeIndexedDb;

describe("what the browser keeps", () => {
  beforeEach(() => {
    fake = createFakeIndexedDb();
    vi.stubGlobal("indexedDB", fake.factory);
  });

  afterEach(() => {
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should be told by what it is and how much, with what is of no project anymore", async () => {
    await writeProject("one", HUD, 1000);
    await writePicture("one", { name: "a.png", type: "image/png", bytes: new Uint8Array(100) });
    await writePicture("gone", { name: "b.png", type: "image/png", bytes: new Uint8Array(30) });

    expect(await surveyStorage()).toEqual([null, {
      projects: { count: 1, bytes: toProjectRecord("one", HUD, 1000).project.length },
      game: { count: 0, bytes: 0 },
      models: { count: 0, bytes: 0 },
      customs: { count: 0, bytes: 0 },
      pictures: { count: 2, bytes: 130 },
      unused: { models: [], customs: [], pictures: ["gone"], ties: [], tally: { count: 1, bytes: 30 } },
    }]);
  });

  it("should have the picture for new projects among the pictures, and never among what goes by itself", async () => {
    await writePicture(NEW_PICTURE_ID, { name: "a.png", type: "image/png", bytes: new Uint8Array(100) });

    const [, survey] = await surveyStorage();

    expect(survey).toMatchObject({ pictures: { count: 1, bytes: 100 }, unused: { pictures: [], tally: { count: 0 } } });
  });

  it("should not be told in a browser that does not say what it keeps, and why it is not", async () => {
    fake.refused = new DOMException("The operation is insecure.", "SecurityError");

    const [error, survey] = await surveyStorage();

    expect(survey).toBeNull();
    expect(error?.message).toContain("keeps nothing");
  });
});
