import type { IAskedToast } from "../../test/toasts.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useImportStore } from "../../state/import.state.ts";
import { recordToasts } from "../../test/toasts.ts";
import { SCRIPT_ACCEPT, SCRIPT_MAX_BYTES } from "../consts/import.const.ts";
import { READER_PART } from "../consts/part.const.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { EPartFailure } from "../enums/part-failure.enum.ts";
import { PartError } from "../errors/part.error.ts";
import { isScriptFile, openScriptFile, openScriptText, pickScript } from "./source.helper.ts";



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

describe("the code that is to be imported", () => {
  beforeEach(() => {
    picked = null;
    ({ toasts, stop } = recordToasts());
  });

  afterEach(() => stop());

  describe("from a file the user picks", () => {
    it("should be the code of the file, under its name", async () => {
      picked = new File(["new Text:a;\r\n"], "hud.pwn");
      await pickScript();

      expect(accepted).toBe(SCRIPT_ACCEPT);
      expect(useImportStore.getState()).toMatchObject({ source: "new Text:a;\n", file: "hud.pwn" });
    });

    it("should be the code of a file of any encoding an editor of Windows saves", async () => {
      const code = "a = TextDrawCreate(1.0, 2.0, \"\u00E9\");";
      const wide = [0xFF, 0xFE, ...Array.from(code).flatMap(letter => [letter.charCodeAt(0) & 0xFF, letter.charCodeAt(0) >> 8])];

      for (const bytes of [new TextEncoder().encode(`\uFEFF${code}`), Uint8Array.from(wide), Uint8Array.from(code, letter => letter.charCodeAt(0))]) {
        picked = new File([bytes], "hud.pwn");
        await pickScript();

        expect(useImportStore.getState().source).toBe(code);
      }
    });

    it("should have the bytes of a script in the code page of another language as they are, for its own fonts to draw", async () => {
      // "Привет" as Windows-1251 has it.
      picked = new File([Uint8Array.from([...new TextEncoder().encode("x(\""), 0xCF, 0xF0, 0xE8, 0xE2, 0xE5, 0xF2, 0x93, 0xA0, ...new TextEncoder().encode("\");")])], "hud.pwn");
      await pickScript();

      expect(useImportStore.getState().source).toBe("x(\"\u00CF\u00F0\u00E8\u00E2\u00E5\u00F2\u201C\u00A0\");");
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
      expect(toasts.map(toast => [toast.description, toast.type])).toEqual([["gamemode.p was not imported. It holds no text the compiler could read: give the source of the script, a .pwn or .inc file.", "error"]]);
    });

    it("should stay as it was, and say so, when the file is too large or cannot be read", async () => {
      picked = Object.defineProperty(new File(["x"], "movie.txt"), "size", { value: SCRIPT_MAX_BYTES + 1 });
      await pickScript();

      picked = Object.assign(new File(["x"], "gone.pwn"), { arrayBuffer: async () => Promise.reject(new Error("It is gone.")) });
      await pickScript();

      expect(useImportStore.getState().source).toBe("");
      expect(toasts.map(toast => [toast.description, toast.type])).toEqual([
        ["movie.txt was not imported. It is larger than the 8 MB a script can have.", "error"],
        ["gone.pwn could not be read. It is gone.", "error"],
      ]);
    });
  });

  describe("from a file that is handed over", () => {
    it("should be told by what its name ends with", () => {
      expect(["HUD.PWN", "hud.inc", "hud.p", "hud.txt"].every(isScriptFile)).toBe(true);
      expect(["hud.satd.json", "pwn", "hud.pwn.png"].some(isScriptFile)).toBe(false);
    });

    it("should show in the dialog that imports, and open nothing when it is refused", async () => {
      expect(await openScriptFile(Object.defineProperty(new File(["x"], "big.pwn"), "size", { value: SCRIPT_MAX_BYTES + 1 }))).toBe(false);

      expect(useDialogStore.getState().dialog).toBeNull();

      expect(await openScriptFile(new File(["new Text:a;"], "hud.pwn"))).toBe(true);

      expect(useDialogStore.getState().dialog).toBe(EDialog.IMPORT_PAWN);
      expect(useImportStore.getState().file).toBe("hud.pwn");
    });
  });

  describe("from a text", () => {
    it("should show in the dialog that imports when it creates a TextDraw, and be left alone otherwise", async () => {
      expect(await openScriptText("hello")).toBe(false);
      expect(await openScriptText("TextDrawFont(a, 1);")).toBe(false);
      expect(useDialogStore.getState().dialog).toBeNull();

      expect(await openScriptText("a = TextDrawCreate(1.0, 2.0, \"hi\");")).toBe(true);
      expect(useDialogStore.getState().dialog).toBe(EDialog.IMPORT_PAWN);
      expect(useImportStore.getState().source).toBe("a = TextDrawCreate(1.0, 2.0, \"hi\");");
    });

    it("should say that what reads it could not be loaded, and nothing more of the text", async () => {
      vi.spyOn(READER_PART, "load").mockResolvedValueOnce([new PartError(EPartFailure.UNREACHED), null]);

      expect(await openScriptText("a = TextDrawCreate(1.0, 2.0, \"hi\");")).toBe(true);
      expect(useDialogStore.getState().dialog).toBeNull();
      expect(toasts.map(toast => toast.description)).toEqual(["The Pawn import could not be loaded. Check the connection and try again."]);
    });

    it("should be the code that is meant where it was copied from a page or a chat", async () => {
      expect(await openScriptText("a\u00A0= TextDrawCreate(1.0,\u00A02.0, \u201Chi\u201D);")).toBe(true);
      expect(useImportStore.getState().source).toBe("a = TextDrawCreate(1.0, 2.0, \"hi\");");
    });
  });
});
