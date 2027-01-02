import type { IToastRecording } from "../../test/toasts.ts";

import { createDocument, createTextDraw } from "@satd/model";
import { TEMPLATES } from "@satd/template";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useLinkStore } from "../../state/link.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { recordToasts } from "../../test/toasts.ts";
import { LINK_PART, OPENING_PART } from "../consts/part.const.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { EPartFailure } from "../enums/part-failure.enum.ts";
import { PartError } from "../errors/part.error.ts";
import { createProject } from "../project/project.helper.ts";
import { restoreSession, showProject } from "../project/session.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { isLinked, takeAddress, wasJustTaken } from "./address.helper.ts";
import { openLinked, unlockScreen, watchLinks } from "./open.helper.ts";
import { createLink, createLockedLink } from "./pack.helper.ts";



const ADDRESS = "https://satd.ouss.es/";

const TEXT = "@name \"Bank\";\n\na {\n  text: \"Money\";\n}\n";

/**
 * @description
 * Tell what the document that shows is called, and how many TextDraws it has
 *
 * @returns Both
 */
function readShown(): readonly [name: string, count: number] {
  const { name, textdraws } = useDocumentStore.getState().history.present.state;

  return [name, textdraws.length];
}

describe("a screen that comes by link", () => {
  let toasts: IToastRecording;

  beforeEach(async () => {
    vi.restoreAllMocks();
    vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
    await restoreSession();
    showProject("mine", createProject(createDocument({ name: "Mine", textdraws: [createTextDraw({ id: "x", name: "x" })] })));
    toasts = recordToasts();
  });

  afterEach(() => {
    toasts.stop();
    closeDatabase();
    vi.unstubAllGlobals();
    window.history.replaceState(null, "", "/");
    useDialogStore.getState().closeDialog();
  });

  it("should open as a project of its own, which is kept at once and tied to nothing", async () => {
    await openLinked(createLink(ADDRESS, TEXT));

    expect(readShown()).toEqual(["Bank", 1]);
    expect(useProjectStore.getState()).toMatchObject({ file: null });
    expect(useProjectStore.getState().projects.map(({ name }) => name)).toContain("Bank");
    expect(toasts.toasts).toEqual([]);
  });

  it("should go back to the project it made before, a palette or not, and make another one once that was changed", async () => {
    const link = createLink(ADDRESS, TEMPLATES[1]?.sheet ?? "");

    await openLinked(link);

    const { id } = useProjectStore.getState();
    const count = useTabsStore.getState().tabs.length;

    await openLinked(link);

    expect(useProjectStore.getState().id).toBe(id);
    expect(useTabsStore.getState().tabs).toHaveLength(count);

    useDocumentStore.getState().change("Rename", document => ({ ...document, name: "My shop" }));
    await openLinked(link);

    expect(useProjectStore.getState().id).not.toBe(id);
    expect(readShown()[0]).toBe("Shop");
  });

  it("should be called a shared screen where it has no name", async () => {
    await openLinked(createLink(ADDRESS, "a {\n  text: \"Money\";\n}\n"));

    expect(readShown()).toEqual(["Shared screen", 1]);
  });

  it("should ask for its password, and open with that only", async () => {
    await openLinked(await createLockedLink(ADDRESS, TEXT, "open sesame"));

    const { locked } = useLinkStore.getState();

    expect(useDialogStore.getState().dialog).toBe(EDialog.OPEN_LINK);
    expect(readShown()[0]).toBe("Mine");
    expect(locked !== null && await unlockScreen(locked, "sesame")).toBe(false);
    expect(useDialogStore.getState().dialog).toBe(EDialog.OPEN_LINK);
    expect(locked !== null && await unlockScreen(locked, "open sesame")).toBe(true);
    expect(useDialogStore.getState().dialog).toBeNull();
    expect(readShown()).toEqual(["Bank", 1]);
    expect(toasts.toasts).toEqual([]);
  });

  it.each([
    ["cut off", (link: string) => link.slice(0, -8), "The link was not opened. A part of it is missing or was changed on the way, so ask for it again."],
    ["of a newer version", (link: string) => link.replace("#screen=1", "#screen=9"), "The link was not opened. A newer version of SATD made it: reload the page to get that version."],
    ["too large", (link: string) => link.padEnd(40_000, "A"), "The link was not opened. It holds more than a screen can."],
  ])("should be refused when it is %s, and leave what is open as it is", async (_, spoil, said) => {
    await openLinked(spoil(createLink(ADDRESS, TEXT)));

    expect(readShown()[0]).toBe("Mine");
    expect(toasts.toasts.map(({ description }) => description)).toEqual([said]);
  });

  it("should be refused when it holds no screen", async () => {
    await openLinked(createLink(ADDRESS, "Hello there"));

    expect(readShown()[0]).toBe("Mine");
    expect(toasts.toasts.map(({ description }) => description)).toEqual([expect.stringContaining("Shared screen.tds was not opened")]);
  });

  it("should be in the address again where the page has to be loaded anew for it, and gone from there once it is opened", async () => {
    const link = createLink(ADDRESS, TEXT);
    const newer = link.replace("#screen=1", "#screen=9");

    await openLinked(newer);

    expect(window.location.hash).toBe(newer.slice(newer.indexOf("#")));

    await openLinked(link);

    expect(window.location.hash).toBe("");
    expect(readShown()[0]).toBe("Bank");
  });

  it("should be in the address again as well where its password was right and what opens a screen could not be loaded", async () => {
    const link = await createLockedLink(ADDRESS, TEXT, "open sesame");

    await openLinked(link);
    vi.spyOn(OPENING_PART, "load").mockResolvedValueOnce([new PartError(EPartFailure.REPLACED), null]);

    expect(await unlockScreen(useLinkStore.getState().locked!, "open sesame")).toBe(true);
    expect(window.location.hash).toBe(link.slice(link.indexOf("#")));
    expect(readShown()[0]).toBe("Mine");

    window.history.replaceState(null, "", "/");
  });

  it("should be gone from the address once it shows after it was tried again", async () => {
    vi.spyOn(OPENING_PART, "load").mockResolvedValueOnce([new PartError(EPartFailure.UNREACHED), null]);
    await openLinked(createLink(ADDRESS, TEXT));

    expect(isLinked()).toBe(true);

    toasts.toasts.at(-1)?.actionProps?.onClick();
    await vi.waitFor(() => expect(readShown()[0]).toBe("Bank"));

    expect(isLinked()).toBe(false);
  });

  it("should offer to try again where what opens it could not be loaded", async () => {
    vi.spyOn(LINK_PART, "load").mockResolvedValueOnce([new PartError(EPartFailure.UNREACHED), null]);
    await openLinked(createLink(ADDRESS, TEXT));

    expect(toasts.toasts).toMatchObject([{ description: "What opens links could not be loaded. Check the connection and try again.", actionProps: { children: "Try again" } }]);

    toasts.toasts[0]?.actionProps?.onClick();
    await vi.waitFor(() => expect(readShown()).toEqual(["Bank", 1]));
  });

  describe("in the address of the page", () => {
    it("should open as the editor shows, and be gone from the address by then", async () => {
      window.history.replaceState(null, "", `/?x=1${new URL(createLink(ADDRESS, TEXT)).hash}`);

      const stop = watchLinks();

      expect(window.location.href.endsWith("/?x=1")).toBe(true);
      await vi.waitFor(() => expect(readShown()).toEqual(["Bank", 1]));
      stop();
    });

    it("should open when it is put there while the editor is open, until nobody listens", async () => {
      const stop = watchLinks();
      const { hash } = new URL(createLink(ADDRESS, TEXT));

      window.history.replaceState(null, "", hash);
      window.dispatchEvent(new HashChangeEvent("hashchange"));
      await vi.waitFor(() => expect(readShown()).toEqual(["Bank", 1]));
      stop();

      window.history.replaceState(null, "", hash);
      window.dispatchEvent(new HashChangeEvent("hashchange"));

      expect(isLinked()).toBe(true);
    });

    it("should leave any other address as it is", () => {
      window.history.replaceState(null, "", "/#about");
      watchLinks()();

      expect(window.location.hash).toBe("#about");
      expect(isLinked()).toBe(false);
      expect(isLinked(`${ADDRESS}#screen=1abc`)).toBe(true);
    });

    it("should be known for a moment after it was taken, and not after that", () => {
      vi.useFakeTimers({ toFake: ["performance"] });
      window.history.replaceState(null, "", "/#screen=1abc");

      const address = takeAddress();

      expect(address.endsWith("/#screen=1abc")).toBe(true);
      expect(wasJustTaken(`${address}d`)).toBe(false);
      expect(wasJustTaken(address)).toBe(true);
      // Once more is a click on the same link.
      expect(wasJustTaken(address)).toBe(false);

      window.history.replaceState(null, "", "/#screen=1abc");
      takeAddress();
      vi.advanceTimersByTime(11_000);

      expect(wasJustTaken(address)).toBe(false);
      vi.useRealTimers();
    });
  });
});
