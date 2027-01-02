import type { ITestClipboard } from "../../test/clipboard.ts";
import type { IToastRecording } from "../../test/toasts.ts";

import { parseSheet, printSheet } from "@satd/dsl";
import { createDocument, createTextDraw } from "@satd/model";
import { TEMPLATES } from "@satd/template";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { giveClipboard } from "../../test/clipboard.ts";
import { recordToasts } from "../../test/toasts.ts";
import { runCommand } from "../commands/command.helper.ts";
import { ENGINE_PART, LINK_PART } from "../consts/part.const.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { EPartFailure } from "../enums/part-failure.enum.ts";
import { PartError } from "../errors/part.error.ts";
import { readSheetFile } from "../sheet/open.helper.ts";
import { openLink, readLink } from "./pack.helper.ts";
import { canShare, copyLink, copyLockedLink } from "./share.helper.ts";



const TEXT = "@name \"Bank: 1\";\n\na {\n  shadow: 1;\n}\n";

/**
 * @description
 * Read the text a link holds
 *
 * @param link - The link
 * @param password - Its password, none unless given
 * @returns The text, or null when it does not open
 */
async function read(link: string, password?: string): Promise<string | null> {
  const [, screen] = readLink(link);

  return screen === null ? null : (await openLink(screen, password))[1];
}

/**
 * @description
 * Have a screen of TextDraws that nothing makes smaller
 *
 * @param count - How many
 */
function fill(count: number): void {
  const textdraws = Array.from({ length: count }, (_, index) => createTextDraw({ id: `t${index}`, name: `t${index}`, text: Array.from({ length: 12 }, (_, at) => ((index + 1) * (at + 7) * 7919 % 46_656).toString(36)).join(""), position: { x: index * 37 % 640, y: index * 91 % 448 } }));

  useDocumentStore.getState().open(createDocument({ name: "Much", textdraws }));
}

describe("a screen on its way out as a link", () => {
  let clipboard: ITestClipboard;
  let toasts: IToastRecording;

  beforeEach(() => {
    vi.restoreAllMocks();
    useDocumentStore.getState().open(createDocument({ name: "Bank: 1", textdraws: [createTextDraw({ id: "a", name: "a", shadow: 1 })] }));
    clipboard = giveClipboard();
    toasts = recordToasts();
  });

  afterEach(() => {
    toasts.stop();
    vi.unstubAllGlobals();
  });

  it("should be copied with all of it behind the address of the editor", async () => {
    await copyLink();

    expect(clipboard.text.startsWith(`${window.location.origin}${window.location.pathname}#screen=1`)).toBe(true);
    expect(await read(clipboard.text)).toBe(TEXT);
    expect(toasts.toasts.map(({ description }) => description)).toEqual(["Copied the link. Whoever opens it gets this screen as a project of their own."]);
  });

  it("should be copied in the very click once what makes it is there, and after that while it is not", async () => {
    await Promise.all([ENGINE_PART.load(), LINK_PART.load()]);

    const write = vi.spyOn(navigator.clipboard, "writeText");

    void copyLink();

    expect(write).toHaveBeenCalledOnce();
  });

  it("should hold what comes ready-made by what it is, and be the same text again", async () => {
    const [, project] = await readSheetFile({ name: "shop.tds", text: TEMPLATES[1]?.sheet ?? "" });

    useDocumentStore.getState().open(project?.document ?? createDocument({ name: "" }));
    await copyLink();

    expect(clipboard.text.length).toBeLessThan(2000);
    expect(printSheet(parseSheet(await read(clipboard.text) ?? "").document)).toBe(TEMPLATES[1]?.sheet);
  });

  it("should say of a long one where it does not go, and offer a file for there", async () => {
    fill(60);
    await copyLink();

    expect(clipboard.text.length).toBeGreaterThan(2000);
    expect(toasts.toasts[0]?.description).toBe(`Copied the link. It has ${clipboard.text.length.toLocaleString("en")} characters, and a message on Discord takes 2,000. Save the screen as text to send it there as a file.`);
    expect(toasts.toasts[0]?.actionProps?.children).toBe("Save as text");
  });

  it("should not be copied when it is too large for any, which is said with the same offer", async () => {
    fill(1200);
    await copyLink();

    expect(clipboard.text).toBe("");
    expect(toasts.toasts.map(({ description }) => description)).toEqual(["This screen is too large for a link. Save it as text to send it as a file."]);
  });

  it("should open with its password only, and close the dialog that asked for it", async () => {
    useDialogStore.getState().openDialog(EDialog.LOCK_LINK);
    await copyLockedLink("open sesame");

    expect(clipboard.text).toContain("#screen=2");
    expect(await read(clipboard.text, "open sesame")).toBe(TEXT);
    expect(await read(clipboard.text, "open")).toBeNull();
    expect(useDialogStore.getState().dialog).toBeNull();
  });

  it("should copy nothing when what makes it could not be loaded, which is said", async () => {
    vi.spyOn(LINK_PART, "get").mockReturnValueOnce(null);
    vi.spyOn(LINK_PART, "load").mockResolvedValueOnce([new PartError(EPartFailure.UNREACHED), null]);
    await copyLink();

    expect(clipboard.text).toBe("");
    expect(toasts.toasts.map(({ description }) => description)).toEqual(["What makes links could not be loaded. Check the connection and try again."]);
  });

  it("should not be there for an empty screen", () => {
    expect(canShare()).toBe(true);

    useDocumentStore.getState().open(createDocument({ name: "Untitled" }));

    expect(canShare()).toBe(false);
    expect(runCommand(ECommand.COPY_LINK)).toBe(false);
    expect(runCommand(ECommand.COPY_LOCKED_LINK)).toBe(false);
    expect(useDialogStore.getState().dialog).toBeNull();
  });
});
