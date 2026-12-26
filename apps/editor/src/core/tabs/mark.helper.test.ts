import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useTabsStore } from "../../state/tabs.state.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { openTabs } from "../../test/tabs.ts";
import { EAway } from "../enums/away.enum.ts";
import { ESaveStatus } from "../enums/save-status.enum.ts";
import { ESaveTone } from "../enums/save-tone.enum.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { ETabMark } from "../enums/tab-mark.enum.ts";
import { keepProject } from "../project/autosave.helper.ts";
import { readProjectMark, toOtherMark } from "../project/mark.helper.ts";
import { snapshotProject } from "../project/snapshot.helper.ts";
import { toFileTie, toProjectFile } from "../project/tie.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { goToTab } from "./going.helper.ts";
import { readTabMark, toTabMark } from "./mark.helper.ts";
import { changeWork, findWork } from "./work.helper.ts";



describe("what a tab says of its project", () => {
  beforeEach(() => {
    vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
  });

  afterEach(async () => {
    await keepProject();
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should be the worst there is, and nothing when all is well or is on its way", () => {
    expect(toTabMark(EAway.TAKEN, ESaveTone.FAILED)).toBe(ETabMark.AWAY);
    expect(toTabMark(null, ESaveTone.FAILED)).toBe(ETabMark.UNKEPT);
    expect(toTabMark(null, ESaveTone.BEHIND)).toBe(ETabMark.BEHIND);
    expect(toTabMark(null, ESaveTone.BUSY)).toBeNull();
    expect(toTabMark(null, ESaveTone.DONE)).toBeNull();
  });

  it("should be read from what the window has of it once its tab was left", async () => {
    await openTabs("one", "two");
    await goToTab("two");

    const read = (): unknown => readTabMark(useTabsStore.getState().tabs[0]!);
    const work = findWork("one")!;
    const tie = toFileTie({ name: "one.satd.json", text: "", modifiedAt: 1000, handle: null }, snapshotProject(work));
    const file = { ...toProjectFile(tie, work), mark: toOtherMark(readProjectMark(work)) };

    expect(read()).toBeNull();

    changeWork("one", now => ({ ...now, project: { ...now.project, file } }));
    expect(read()).toBe(ETabMark.BEHIND);

    changeWork("one", now => ({ ...now, project: { ...now.project, status: ESaveStatus.FAILED, failure: EStorageFailure.FULL } }));
    expect(read()).toBe(ETabMark.UNKEPT);

    changeWork("one", now => ({ ...now, project: { ...now.project, away: EAway.TAKEN } }));
    expect(read()).toBe(ETabMark.AWAY);
  });

  it("should be what it was as the window was closed, for one that was not read since", async () => {
    await openTabs("one", "two");

    const [, tab] = useTabsStore.getState().tabs;

    expect(readTabMark(tab!)).toBeNull();
    expect(readTabMark({ ...tab!, isBehind: true })).toBe(ETabMark.BEHIND);
    expect(readTabMark({ ...tab!, isBehind: true, isAway: true })).toBe(ETabMark.AWAY);
  });
});
