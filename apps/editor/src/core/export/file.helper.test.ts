import type { ITestClipboard } from "../../test/clipboard.ts";

import { createDocument, createTextDraw } from "@satd/model";
import { exportPawn } from "@satd/pawn";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useScriptStore } from "../../state/script.state.ts";
import { giveClipboard } from "../../test/clipboard.ts";
import { TIP_STORAGE_KEY } from "../consts/storage.const.ts";
import { EReach } from "../enums/reach.enum.ts";
import * as toasts from "../toast/toast.helper.ts";
import { copyScript, downloadScript, hasScript } from "./file.helper.ts";



const TEXTDRAWS = [createTextDraw({ id: "a", name: "Clock", text: "Año" }), createTextDraw({ id: "b", name: "Logo" })];

let clipboard: ITestClipboard;

describe("the code as it leaves the editor", () => {
  beforeEach(() => {
    clipboard = giveClipboard();
    useDocumentStore.getState().open(createDocument({ name: "Speedometer", textdraws: TEXTDRAWS }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("should be there once the document has a TextDraw", () => {
    expect(hasScript()).toBe(true);

    useDocumentStore.getState().open(createDocument({ name: "Speedometer" }));

    expect(hasScript()).toBe(false);
  });

  it("should be copied as it is written, with the ends its lines are to have", async () => {
    useExportStore.getState().setPawn({ lineEnding: "\r\n" });
    await copyScript();

    expect(clipboard.text).toBe(exportPawn(TEXTDRAWS, { lineEnding: "\r\n" }).code);
  });

  it("should be of what is selected alone when that is what shows, and say of how much", async () => {
    const notify = vi.spyOn(toasts, "notify");

    useScriptStore.getState().setReach(EReach.SELECTED);
    useDocumentStore.getState().select(["b"]);
    await copyScript();

    expect(clipboard.text).toBe(exportPawn(TEXTDRAWS.slice(1)).code);
    expect(notify).toHaveBeenCalledExactlyOnceWith("Copied the code of 1 TextDraw for open.mp", expect.anything());
  });

  it("should say which server it is for, and be copied for the other one from there, which the project is for from then on", async () => {
    const notify = vi.spyOn(toasts, "notify");
    const { target } = useExportStore.getState().settings.pawn;

    await copyScript();

    expect(target).toBe("open.mp");
    expect(notify.mock.lastCall?.[0]).toBe("Copied the code of 2 TextDraws for open.mp");
    expect(notify.mock.lastCall?.[1]?.action?.label).toBe("Copy for SA-MP");

    notify.mock.lastCall?.[1]?.action?.run();

    await vi.waitFor(() => expect(notify.mock.lastCall?.[0]).toBe("Copied the code of 2 TextDraws for SA-MP"));
    expect(clipboard.text).toBe(exportPawn(TEXTDRAWS, { target: "samp" }).code);
    expect(useExportStore.getState().settings.pawn.target).toBe("samp");
    expect(notify.mock.lastCall?.[1]?.action?.label).toBe("Copy for open.mp");
  });

  it("should change nothing of another project that was gone to while the message still stood there", async () => {
    const notify = vi.spyOn(toasts, "notify");

    await copyScript();

    const copied = clipboard.text;

    useProjectStore.setState({ id: "another" });
    notify.mock.lastCall?.[1]?.action?.run();

    expect(notify.mock.lastCall?.[0]).toBe("Another project is open now. Go back to the one you copied to have its code for SA-MP.");
    expect(useExportStore.getState().settings.pawn.target).toBe("open.mp");
    expect(clipboard.text).toBe(copied);
  });

  it("should be downloaded as a script named after the project, in the bytes its letters need", async () => {
    const names: Array<string> = [];
    const create = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:satd");

    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      names.push(this.download);
    });
    useExportStore.getState().setPawn({ accents: "raw" });
    await downloadScript();

    const bytes = new Uint8Array(await (create.mock.calls[0]?.[0] as Blob).arrayBuffer());

    expect(names).toEqual(["Speedometer.pwn"]);
    expect(String.fromCharCode(...bytes)).toBe(exportPawn(TEXTDRAWS, { accents: "raw" }).code);
  });

  it("should be counted as a use of the editor each time it is taken along, and not where the browser refused it", async () => {
    const readUses = (): unknown => JSON.parse(localStorage.getItem(TIP_STORAGE_KEY) ?? "{\"uses\":0}").uses;

    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:satd");
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockReturnValue();
    clipboard.allows = false;
    await copyScript();

    expect(readUses()).toBe(0);

    clipboard.allows = true;
    await copyScript();

    expect(readUses()).toBe(1);

    await downloadScript();

    expect(readUses()).toBe(2);
  });
});
