import type { IAskedToast } from "../../test/toasts.ts";

import { createHistory } from "@satd/history";
import { createDocument } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { recordToasts } from "../../test/toasts.ts";
import { ESettingsSection } from "../enums/settings-section.enum.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { takeWork } from "../tabs/work.helper.ts";
import { toastManager } from "../toast/toast.helper.ts";
import { announceFailure, quietFailure, withdrawFailure } from "./failure.helper.ts";
import { saveProjectFile } from "./file.helper.ts";



vi.mock("./file.helper.ts", () => ({ saveProjectFile: vi.fn(async () => true) }));

let toasts: Array<IAskedToast> = [];
let stop: () => void = () => {};

describe("what is said when the browser does not keep the project", () => {
  beforeEach(() => {
    ({ toasts, stop } = recordToasts());
  });

  afterEach(() => {
    withdrawFailure();
    stop();
    vi.restoreAllMocks();
  });

  it("should be said once for a reason, with what it means and what to do about it", () => {
    announceFailure(EStorageFailure.UNAVAILABLE, true);
    announceFailure(EStorageFailure.UNAVAILABLE, true);

    expect(toasts).toMatchObject([{ type: EToastTone.ERROR, actionProps: { children: "Save to a file" } }]);
    expect(toasts[0]?.description).toMatch(/^Not saved: this browser keeps nothing\. .* save it to a file to keep it\.$/);

    toasts[0]?.actionProps?.onClick();

    expect(saveProjectFile).toHaveBeenCalledOnce();
  });

  it("should lead to where there is room to make when the storage is full", () => {
    announceFailure(EStorageFailure.FULL, true);
    toasts[0]?.actionProps?.onClick();

    expect(toasts[0]?.actionProps?.children).toBe("Make room");
    expect(useDialogStore.getState()).toMatchObject({ settings: true, section: ESettingsSection.GAME });
  });

  it("should offer no file while there is no work to put in one", () => {
    announceFailure(EStorageFailure.OUTDATED, false);

    expect(toasts[0]?.actionProps).toBeUndefined();
  });

  it("should give way to another reason, and be said again once the browser had kept the project meanwhile", () => {
    const close = vi.spyOn(toastManager, "close");

    announceFailure(EStorageFailure.FULL, true);
    announceFailure(EStorageFailure.FAILED, true);

    expect(close).toHaveBeenCalledWith(toasts[0]?.id);

    withdrawFailure();
    announceFailure(EStorageFailure.FAILED, true);

    expect(toasts).toHaveLength(3);
  });

  it("should be said once for several projects, say which it is about, save that one, and go once the browser keeps that one", () => {
    const close = vi.spyOn(toastManager, "close");
    const tab = { id: "menu", name: "Menu", work: { ...takeWork(), document: { ...takeWork().document, history: createHistory(createDocument({ name: "Menu" })) } }, isBehind: false, isAway: false, isNew: false, isPinned: false };

    vi.mocked(saveProjectFile).mockClear();
    useTabsStore.getState().arrange([...useTabsStore.getState().tabs, tab]);
    announceFailure(EStorageFailure.UNAVAILABLE, true, "menu");
    announceFailure(EStorageFailure.UNAVAILABLE, true);

    expect(toasts).toHaveLength(1);
    expect(toasts[0]?.description).toMatch(/^Menu\. Not saved: this browser keeps nothing\./);

    toasts[0]?.actionProps?.onClick();
    expect(saveProjectFile).toHaveBeenCalledExactlyOnceWith(false, "menu");

    close.mockClear();
    withdrawFailure();
    expect(close).not.toHaveBeenCalled();

    withdrawFailure("menu");
    expect(close).toHaveBeenCalledExactlyOnceWith(toasts[0]?.id);
  });

  it("should be said of the next project once the one it was said of is closed or has a file with everything", () => {
    const close = vi.spyOn(toastManager, "close");
    const { id } = useProjectStore.getState();

    announceFailure(EStorageFailure.FAILED, true);
    announceFailure(EStorageFailure.FAILED, true, "menu");
    withdrawFailure(id);

    expect(close).toHaveBeenCalledExactlyOnceWith(toasts[0]?.id);

    announceFailure(EStorageFailure.FAILED, true);
    announceFailure(EStorageFailure.FAILED, true, "menu");
    quietFailure();
    announceFailure(EStorageFailure.FAILED, true, "menu");

    expect(toasts).toHaveLength(3);

    withdrawFailure("menu");
  });

  it("should go once a file has everything, and not come back for the same reason", () => {
    const close = vi.spyOn(toastManager, "close");

    announceFailure(EStorageFailure.FULL, true);
    quietFailure();
    announceFailure(EStorageFailure.FULL, true);

    expect(close).toHaveBeenCalledOnce();
    expect(toasts).toHaveLength(1);
  });
});
