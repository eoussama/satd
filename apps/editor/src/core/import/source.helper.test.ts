import type { IAskedToast } from "../../test/toasts.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useImportStore } from "../../state/import.state.ts";
import { recordToasts } from "../../test/toasts.ts";
import { SCRIPT_ACCEPT, SCRIPT_MAX_BYTES } from "../consts/import.const.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { decodeScript, findDroppedScript, openDroppedScript, openScriptText, pickScript } from "./source.helper.ts";



let picked: File | null;
let accepted: string;
let toasts: Array<IAskedToast>;
let stop: () => void;

vi.mock("../file/file.helper.ts", async original => ({
  ...await original<typeof import("../file/file.helper.ts")>(),
  pickFile: async (accept: string) => {
    accepted = accept;

    return picked;
  },
}));

/**
 * @description
 * Make what was dropped on the window
 *
 * @param file - The file that was dropped, or null when what was dropped is no file
 * @returns What was dropped, as a drop tells of it
 */
function transfer(file: File | null): DataTransfer {
  return { items: file === null ? [{ kind: "string" }] : [{ kind: "file", getAsFile: () => file }], files: [] } as unknown as DataTransfer;
}

describe("the code that is to be imported", () => {
  beforeEach(() => {
    picked = null;
    ({ toasts, stop } = recordToasts());
  });

  afterEach(() => stop());

  describe("the encoding of a file", () => {
    it("should be UTF-8 when all of the file is valid UTF-8", () => {
      expect(decodeScript(new TextEncoder().encode("\"® é\""))).toBe("\"® é\"");
    });

    it("should be Windows-1252 otherwise, where each letter is a byte of its own", () => {
      expect(decodeScript(Uint8Array.from([34, 174, 128, 34]))).toBe("\"®€\"");
    });
  });

  describe("from a file the user picks", () => {
    it("should be the code of the file, under its name", async () => {
      picked = new File(["new Text:a;\r\n"], "hud.pwn");
      await pickScript();

      expect(accepted).toBe(SCRIPT_ACCEPT);
      expect(useImportStore.getState()).toMatchObject({ source: "new Text:a;\n", file: "hud.pwn" });
    });

    it("should stay as it was when the user gives up", async () => {
      useImportStore.getState().take("x;");
      await pickScript();

      expect(useImportStore.getState().source).toBe("x;");
      expect(toasts).toEqual([]);
    });

    it("should stay as it was, and say so, when the file holds no text", async () => {
      useImportStore.getState().take("x;");
      picked = new File([Uint8Array.from([0xE0, 0xF1, 0, 8, 0, 0])], "gamemode.p");
      await pickScript();

      expect(useImportStore.getState()).toMatchObject({ source: "x;", file: null });
      expect(toasts.map(toast => [toast.description, toast.type])).toEqual([["gamemode.p holds no text the compiler could read.", "error"]]);
    });

    it("should stay as it was, and say so, when the file is too large or cannot be read", async () => {
      picked = Object.defineProperty(new File(["x"], "movie.txt"), "size", { value: SCRIPT_MAX_BYTES + 1 });
      await pickScript();

      picked = Object.assign(new File(["x"], "gone.pwn"), { arrayBuffer: async () => Promise.reject(new Error("It is gone.")) });
      await pickScript();

      expect(useImportStore.getState().source).toBe("");
      expect(toasts.map(toast => [toast.description, toast.type])).toEqual([
        ["movie.txt is larger than the 8 MB code is read from.", "error"],
        ["gone.pwn could not be read. It is gone.", "error"],
      ]);
    });
  });

  describe("from a file dropped on the window", () => {
    it("should be told by what its name ends with", () => {
      const script = new File([""], "HUD.PWN");

      const text = new File([""], "hud.txt");

      expect(findDroppedScript(transfer(script))).toBe(script);
      expect(findDroppedScript(transfer(text))).toBe(text);
      expect(findDroppedScript(transfer(new File([""], "hud.satd.json")))).toBeNull();
      expect(findDroppedScript(transfer(null))).toBeNull();
    });

    it("should show in the dialog that imports, and open nothing when it is refused", async () => {
      await openDroppedScript(Object.defineProperty(new File(["x"], "big.pwn"), "size", { value: SCRIPT_MAX_BYTES + 1 }));

      expect(useDialogStore.getState().dialog).toBeNull();

      await openDroppedScript(new File(["new Text:a;"], "hud.pwn"));

      expect(useDialogStore.getState().dialog).toBe(EDialog.IMPORT_PAWN);
      expect(useImportStore.getState().file).toBe("hud.pwn");
    });
  });

  describe("from a text", () => {
    it("should show in the dialog that imports when it creates a TextDraw, and be left alone otherwise", () => {
      expect(openScriptText("hello")).toBe(false);
      expect(openScriptText("TextDrawFont(a, 1);")).toBe(false);
      expect(useDialogStore.getState().dialog).toBeNull();

      expect(openScriptText("a = TextDrawCreate(1.0, 2.0, \"hi\");")).toBe(true);
      expect(useDialogStore.getState().dialog).toBe(EDialog.IMPORT_PAWN);
      expect(useImportStore.getState().source).toBe("a = TextDrawCreate(1.0, 2.0, \"hi\");");
    });
  });
});
