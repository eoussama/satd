import type { ISheetTyping } from "../types/sheet.type.ts";

import { undoLabel } from "@satd/history";
import { createDocument, createTextDraw } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { follow, GILDED, keepPalettes, makePalette, regild, SHOP } from "../../test/palettes.ts";
import { PALETTES_PART } from "../consts/part.const.ts";
import { SHEET_PAUSE, SHEET_SETTLE } from "../consts/sheet.const.ts";
import { EPaletteStanding } from "../enums/palette-standing.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { changePalette, takeSharedPalettes } from "../palette/change.helper.ts";
import { listPalettes } from "../palette/list.helper.ts";
import { watchPalettes } from "../palette/watch.helper.ts";
import { findChange } from "./diff.helper.ts";
import { leaveSheet, pickFromSheet, settleSheet, shareLeft, typeSheet, watchSheet } from "./sync.helper.ts";



let stops: ReadonlyArray<() => void> = [];

/**
 * @description
 * Read the text as it is shown: what is typed, or what the document says
 *
 * @returns The text
 */
function shown(): string {
  const { draft, said } = useSheetStore.getState();

  return draft?.source ?? said?.reading.source ?? "";
}

/**
 * @description
 * Read the text, once it says the document
 *
 * @returns The text
 */
function text(): string {
  settleSheet(false);

  return shown();
}

/**
 * @description
 * Type something in the text in place of something it has, with the caret right behind it then
 *
 * @param before - What is replaced
 * @param after - What stands there then
 * @param joins - Whether it is a letter that can be one step with the one before, which it is not unless given
 */
function type(before: string, after: string, joins: boolean = false): void {
  const source = text().replace(before, () => after);
  const change = findChange(text(), source)!;
  const caret = change.start + change.text.length;
  const how: ISheetTyping = { key: null, joins, from: caret, to: caret };

  typeSheet(source, change, how);
  vi.advanceTimersByTime(joins ? 0 : SHEET_PAUSE);
}

/**
 * @description
 * Put the caret somewhere in the text
 *
 * @param place - What stands right behind it then
 */
function goTo(place: string): void {
  const offset = shown().indexOf(place);

  pickFromSheet(offset, offset);
}

/**
 * @description
 * Read the document as it is now
 *
 * @returns The document
 */
function present() {
  return useDocumentStore.getState().history.present.state;
}

/**
 * @description
 * Read a TextDraw of the document
 *
 * @param index - Its place, the first unless given
 * @returns The TextDraw
 */
function draw(index: number = 0) {
  return present().textdraws[index];
}

/**
 * @description
 * Read the palettes the browser has
 *
 * @returns The palettes
 */
function shared() {
  return usePaletteStore.getState().palettes;
}

describe("the palettes of the text", () => {
  beforeEach(async () => {
    await PALETTES_PART.load();
    vi.useFakeTimers();
    keepPalettes(SHOP);
    useDocumentStore.getState().open(createDocument({
      name: "Shop",
      palettes: [SHOP],
      textdraws: [
        createTextDraw({ id: "a", name: "a", position: { x: 1, y: 2 }, ...GILDED }),
        createTextDraw({ id: "b", name: "b", color: 0xF2C14E80, boxColor: 0x10141FFF, named: { color: follow("gold", 0x80), boxColor: follow("ink") } }),
      ],
    }));
    useSettingsStore.getState().togglePanel(EPanel.SHEET);
    stops = [watchPalettes(), watchSheet()];
    // A comment of the user's tells whether the text was printed anew.
    type("a {", "// Mine\na {");
  });

  afterEach(() => {
    stops.forEach(stop => stop());
    vi.useRealTimers();
  });

  it("should be those of the document, and what follows a color its name", () => {
    expect(text()).toBe("@name \"Shop\";\n\n@palette \"Los Santos\" {\n  $gold: #F2C14EFF;\n  $ink: #10141FFF;\n}\n\n// Mine\na {\n  position: 1 2;\n  color: $gold;\n}\n\nb {\n  color: $gold 128;\n  box-color: $ink;\n}\n");
  });

  describe("as something is typed", () => {
    it("should leave what the colors follow as it is while anything else is typed", () => {
      type("position: 1 2;", "position: 5 2;");

      expect(draw()).toMatchObject({ position: { x: 5 }, ...GILDED });

      type("a {", "c {");

      expect(draw()).toMatchObject({ name: "c", ...GILDED });
      expect(present().palettes).toEqual([SHOP]);
    });

    it("should have a color be free that is typed over, and follow the one whose name is typed", () => {
      type("color: $gold;", "color: #112233;");

      expect(draw()).toMatchObject({ color: 0x112233FF });
      expect(draw()).not.toHaveProperty("named");
      expect(present().palettes).toEqual([SHOP]);

      type("color: #112233;", "color: $ink 9;");

      expect(draw()).toMatchObject({ color: 0x10141F09, named: { color: follow("ink", 9) } });

      useDocumentStore.getState().undo();
      useDocumentStore.getState().undo();

      expect(draw()).toMatchObject(GILDED);
      expect(text()).toContain("color: $gold;");
    });

    it("should keep the color, and what it follows, while the name or the alpha is half typed", () => {
      type("color: $gold;", "color: $gol;");

      expect(draw()).toMatchObject(GILDED);

      type("color: $gol;", "color: $gold;");
      type("color: $gold 128;", "color: $gold 12x;");

      expect(draw(1)).toMatchObject({ color: 0xF2C14E80, named: { color: follow("gold", 0x80) } });
    });

    it("should change everything at once with a value that is typed in the palette, and keep all of it while the value is half typed", () => {
      type("#F2C14EFF", "#112233");

      expect(draw()).toMatchObject({ color: 0x112233FF, named: { color: follow("gold") } });
      expect(draw(1)).toMatchObject({ color: 0x11223380, named: { color: follow("gold", 0x80) } });
      expect(present().palettes).toEqual([regild(0x112233FF)]);

      type("#112233;", "#11223;");

      expect(draw()?.color).toBe(0x112233FF);
      expect(present().palettes).toEqual([regild(0x112233FF)]);
    });

    it("should have a new line be a new color of the palette, and one that is taken out leave its color where it was used", () => {
      type("  $ink: #10141FFF;\n", "  $ink: #10141FFF;\n  $mint: #5FD3A1;\n");

      expect(present().palettes[0]?.colors.map(({ id }) => id)).toEqual(["gold", "ink", "mint"]);
      expect(present().palettes[0]?.id).toBe("shop");

      type("  $gold: #F2C14EFF;\n", "");

      expect(present().palettes[0]?.colors.map(({ id }) => id)).toEqual(["ink", "mint"]);
      expect(draw()).toMatchObject({ color: 0xF2C14EFF });
      expect(draw()).not.toHaveProperty("named");
      expect(draw(1)?.named).toEqual({ boxColor: follow("ink") });
      // Where it was used the text goes on saying the name, and says that nothing defines it.
      expect(text()).toContain("color: $gold;");
    });

    it("should lose nobody a color whose line is cut and pasted a line lower, under the id it had", () => {
      type("  $gold: #F2C14EFF;\n", "");
      type("  $ink: #10141FFF;\n", "  $ink: #10141FFF;\n  $gold: #F2C14EFF;\n");

      expect(present().palettes[0]?.colors.map(({ id }) => id)).toEqual(["ink", "gold"]);
      expect(draw()).toMatchObject(GILDED);
      expect(draw(1)?.named).toEqual({ color: follow("gold", 0x80), boxColor: follow("ink") });
    });

    it("should have a palette whose block is cut and pasted be the one it was", () => {
      const block = "@palette \"Los Santos\" {\n  $gold: #F2C14EFF;\n  $ink: #10141FFF;\n}\n\n";

      type(block, "");

      expect(present().palettes).toEqual([]);
      expect(draw()).not.toHaveProperty("named");

      type("// Mine", `${block}// Mine`);

      expect(present().palettes).toEqual([SHOP]);
      expect(draw()).toMatchObject(GILDED);
      expect(shared()).toEqual([SHOP]);
    });

    it("should have one that is typed in be of this project alone, and be the browser's where that has the very same", () => {
      const mint = makePalette("mint", { mint: 0x5FD3A1FF });

      keepPalettes(mint);
      type("// Mine", "@palette Bank {\n  $vault: #111;\n}\n\n// Mine");

      expect(present().palettes.map(({ name }) => name)).toEqual(["Los Santos", "Bank"]);
      expect(shared().map(({ name }) => name)).toEqual(["Los Santos", "mint"]);

      type("// Mine", "@palette mint {\n  $mint: #5FD3A1;\n}\n\n// Mine");

      expect(present().palettes[2]).toBe(mint);
    });

    it("should go on calling a color what it means once another palette comes in that has the name too", () => {
      type("// Mine", "@palette Bank {\n  $gold: #111;\n}\n\n// Mine");

      expect(text()).toContain("a {\n  position: 1 2;\n  color: $Los_Santos.gold;\n}");
      expect(text()).toContain("  color: $Los_Santos.gold 128;");
      expect(draw()).toMatchObject(GILDED);
      expect(useSheetStore.getState().said?.reading.faults).toEqual([]);

      useDocumentStore.getState().undo();

      expect(text()).toContain("  color: $gold;");
      expect(present().palettes).toEqual([SHOP]);
    });

    it("should leave a named value of the user's own to mean what it says", () => {
      type("// Mine", "$gold: #ABC;\n// Mine");

      expect(draw()).toMatchObject({ color: 0xAABBCCFF });
      expect(draw()).not.toHaveProperty("named");
      expect(text()).toContain("  color: $gold;");
    });
  });

  describe("as a name is typed over", () => {
    it("should be taken once the caret leaves its line, with every line that uses it, as one step", () => {
      const steps = useDocumentStore.getState().history.past.length;

      type("$gold: ", "$gol: ", true);
      type("$gol: ", "$gola: ", true);
      type("$gola: ", "$amber: ", true);

      expect(present().palettes).toEqual([SHOP]);
      expect(text()).toContain("$amber: #F2C14EFF;");
      expect(text()).toContain("color: $gold;");

      goTo("// Mine");

      expect(present().palettes[0]?.colors[0]).toEqual({ id: "gold", name: "amber", color: 0xF2C14EFF });
      expect(draw()).toMatchObject(GILDED);
      expect(text()).toContain("  color: $amber;\n}\n\nb {\n  color: $amber 128;");
      expect(useDocumentStore.getState().history.past).toHaveLength(steps + 1);

      useDocumentStore.getState().undo();

      expect(present().palettes).toEqual([SHOP]);
      expect(text()).toContain("$gold: #F2C14EFF;");
      expect(text()).toContain("  color: $gold;");
    });

    it("should be taken with the new line that is typed behind its own", () => {
      type("$gold: ", "$amber: ", true);
      type("#F2C14EFF;\n", "#F2C14EFF;\n  \n", true);

      expect(present().palettes).toEqual([{ ...SHOP, colors: [{ id: "gold", name: "amber", color: 0xF2C14EFF }, SHOP.colors[1]] }]);
      expect(text()).toContain("  color: $amber;");
      expect(draw()).toMatchObject(GILDED);
    });

    it("should wait though all of the line is typed over, or nothing of it is left, and be another color where it goes whole", () => {
      type("$gold: #F2C14EFF;", "");

      expect(present().palettes).toEqual([SHOP]);

      type("{\n  \n", "{\n  $amber: #111;\n");
      goTo("// Mine");

      expect(present().palettes[0]?.colors[0]).toEqual({ id: "gold", name: "amber", color: 0x111111FF });
      expect(draw()).toMatchObject({ color: 0x111111FF, named: { color: follow("gold") } });
      expect(text()).toContain("  color: $amber;");
    });

    it("should be the name of the palette too, and what is written with its word", () => {
      type("// Mine", "@palette Bank {\n  $gold: #111;\n}\n\n// Mine");
      goTo("// Mine");
      type("\"Los Santos\"", "\"San Fierro\"");

      expect(present().palettes[0]?.name).toBe("Los Santos");

      goTo("// Mine");

      expect(present().palettes[0]).toEqual({ ...SHOP, name: "San Fierro" });
      expect(text()).toContain("  color: $San_Fierro.gold;");
      expect(draw()).toMatchObject(GILDED);
    });

    it("should be taken as the field is left as well", () => {
      type("$gold: ", "$amber: ");
      leaveSheet();

      expect(present().palettes[0]?.colors[0]?.name).toBe("amber");
      expect(shared()[0]?.colors[0]?.name).toBe("amber");
    });
  });

  describe("and the browser", () => {
    it("should hear of what is typed once the caret has left the block, as one change of all of it", () => {
      type("#F2C14EFF", "#112233");
      goTo("$ink");
      type("  $ink: #10141FFF;\n", "  $ink: #10141FFF;\n  $mint: #5FD3A1;\n");

      expect(shared()).toEqual([SHOP]);

      goTo("// Mine");

      expect(shared()).toEqual(present().palettes);
      expect(shared()[0]?.colors.map(({ color, id }) => [id, color])).toEqual([["gold", 0x112233FF], ["ink", 0x10141FFF], ["mint", 0x5FD3A1FF]]);
    });

    it("should hear nothing of a line that is cut and pasted, nor of a block that is deleted", () => {
      const put = vi.spyOn(usePaletteStore.getState(), "put");

      type("  $gold: #F2C14EFF;\n", "");
      type("  $ink: #10141FFF;\n", "  $gold: #F2C14EFF;\n  $ink: #10141FFF;\n");
      goTo("// Mine");
      type("@palette \"Los Santos\" {\n  $gold: #F2C14EFF;\n  $ink: #10141FFF;\n}\n\n", "");
      goTo("position");

      expect(shared()).toEqual([SHOP]);
      expect(put).not.toHaveBeenCalled();
    });

    it("should be taken back by an undo of it, before and after it was told", () => {
      type("#F2C14EFF", "#112233");
      useDocumentStore.getState().undo();
      goTo("// Mine");

      expect(shared()).toEqual([SHOP]);

      type("#F2C14EFF", "#112233");
      type("#10141FFF", "#445566");
      goTo("// Mine");

      expect(shared()).toEqual(present().palettes);

      useDocumentStore.getState().undo();

      expect(shared()).toEqual([regild(0x112233FF)]);

      useDocumentStore.getState().undo();

      expect(shared()).toEqual([SHOP]);
      expect(text()).toContain("$gold: #F2C14EFF;\n  $ink: #10141FFF;");

      useDocumentStore.getState().redo();

      expect(shared()).toEqual([regild(0x112233FF)]);
    });

    it("should hear of what is typed after an undo or a redo with the caret still in the block", () => {
      type("#F2C14EFF", "#112233");
      useDocumentStore.getState().undo();
      useDocumentStore.getState().redo();
      type("#112233", "#445566");
      goTo("// Mine");

      expect(shared()).toEqual([regild(0x445566FF)]);

      type("#445566", "#778899");
      useDocumentStore.getState().undo();
      useDocumentStore.getState().undo();

      expect(shared()).toEqual(present().palettes);

      type("#112233", "#AABBCC");
      goTo("// Mine");

      expect(shared()).toEqual([regild(0xAABBCCFF)]);
      expect(shared()).toEqual(present().palettes);
    });

    it("should hear of a value that was typed in a block that is cut right after and pasted somewhere else", () => {
      const block = "@palette \"Los Santos\" {\n  $gold: #112233;\n  $ink: #10141FFF;\n}\n\n";

      type("#F2C14EFF", "#112233");
      type(block, "");
      goTo("// Mine");

      expect(shared()).toEqual([SHOP]);

      type("b {", `${block}b {`);
      goTo("// Mine");

      expect(shared()).toEqual([regild(0x112233FF)]);
      expect(present().palettes).toEqual(shared());

      for (let step = 0; step < 3; step++) {
        useDocumentStore.getState().undo();
      }

      expect(shared()).toEqual([SHOP]);
      expect(present().palettes).toEqual([SHOP]);
    });

    it("should hear of a color that is picked for a line the caret is not in, and wait for the caret where it is", () => {
      type("#F2C14EFF", "#112233");
      shareLeft(shown().indexOf("$ink"));

      expect(shared()).toEqual([SHOP]);

      shareLeft(shown().indexOf("// Mine"));

      expect(shared()).toEqual([regild(0x112233FF)]);
    });

    it("should hear of what is typed as the panel is closed", () => {
      type("#F2C14EFF", "#112233");
      useSettingsStore.getState().togglePanel(EPanel.SHEET);

      expect(shared()).toEqual([regild(0x112233FF)]);
    });

    it("should have its palettes as they are once another text is pasted over all there is, or a block over another one", () => {
      const paste = (before: string, after: string): void => {
        type(before, after);
        goTo("// Mine");
      };

      paste(text(), "@palette Bank {\n  $blue: #0044FF;\n  $snow: #FFF;\n}\n\n// Mine\na {\n  color: $blue;\n}\n");

      expect(shared()).toEqual([SHOP]);
      expect(present().palettes).toMatchObject([{ name: "Bank", colors: [{ id: "blue" }, { id: "snow" }] }]);
      expect(present().palettes[0]?.id).not.toBe("shop");
      expect(draw()).toMatchObject({ color: 0x0044FFFF, named: { color: { palette: present().palettes[0]?.id, color: "blue" } } });

      useDocumentStore.getState().undo();

      expect(present().palettes).toEqual([SHOP]);

      type("@palette \"Los Santos\" {\n  $gold: #F2C14EFF;\n  $ink: #10141FFF;\n}", "@palette \"Los Santos\" { $gold: #F2C14EFF; $ink: #10141FFF; }");
      paste("@palette \"Los Santos\" { $gold: #F2C14EFF; $ink: #10141FFF; }", "@palette Bank { $blue: #0044FF; $snow: #FFF; }");

      expect(shared()).toEqual([SHOP]);
      expect(present().palettes[0]?.id).not.toBe("shop");
    });

    it("should have a name that is pasted over another one be that one's, as one that is typed", () => {
      type("\"Los Santos\"", "Bank");
      goTo("$gold: ");
      type("$gold: #F2C14EFF", "$amber: #112233");
      goTo("// Mine");

      expect(shared()).toEqual([{ id: "shop", name: "Bank", colors: [{ id: "gold", name: "amber", color: 0x112233FF }, SHOP.colors[1]] }]);
    });

    it("should be as the project has it for whoever tells the two apart, for as long as something is typed that it is yet to hear of", () => {
      const standing = (): string | undefined => {
        const { palettes, typed } = usePaletteStore.getState();

        return listPalettes(present(), palettes, typed)[0]?.standing;
      };

      type("#F2C14EFF", "#112233");
      expect(shared()).toEqual([SHOP]);
      expect(standing()).toBe(EPaletteStanding.SHARED);
      // Nor is the project brought back to what the browser has until then.
      expect(takeSharedPalettes()).toBe(false);
      goTo("// Mine");
      expect(standing()).toBe(EPaletteStanding.SHARED);

      // Once it has heard of it, what it had before that is another color as any other is.
      usePaletteStore.getState().put("shop", SHOP);
      expect(standing()).toBe(EPaletteStanding.OTHER);
      usePaletteStore.getState().put("shop", regild(0x112233FF));

      // Another window gives it a color of its own while something is typed here.
      type("#112233", "#445566");
      expect(standing()).toBe(EPaletteStanding.SHARED);
      usePaletteStore.getState().put("shop", regild(5));
      expect(standing()).toBe(EPaletteStanding.OTHER);
      goTo("// Mine");
      expect(shared()).toEqual([regild(5)]);
      expect(standing()).toBe(EPaletteStanding.OTHER);

      // What the project has otherwise anyway is so as something is typed in it, too.
      type("#445566", "#778899");
      expect(standing()).toBe(EPaletteStanding.OTHER);
    });

    it("should hear of what is taken only once the caret has left the block, as in a long text", () => {
      typeSheet(shown().replace("#F2C14EFF", "#112233").replace("\nb {", "\nb"), { start: shown().indexOf("#F2C14EFF"), end: shown().length, text: shown().slice(shown().indexOf("#F2C14EFF")).replace("#F2C14EFF", "#112233").replace("\nb {", "\nb") }, { key: null, joins: false, from: 0, to: 0 });

      // Something is missing in it, and nothing of it is taken before the typing has rested.
      expect(present().palettes).toEqual([SHOP]);
      pickFromSheet(0, 0);
      vi.advanceTimersByTime(SHEET_SETTLE);

      expect(present().palettes).toEqual([regild(0x112233FF)]);
      expect(shared()).toEqual([regild(0x112233FF)]);
    });

    it("should not hear of what is typed in a palette the project has otherwise, nor lose what another tab did meanwhile", () => {
      usePaletteStore.getState().put("shop", regild(5));
      type("#F2C14EFF", "#112233");
      goTo("// Mine");

      expect(shared()).toEqual([regild(5)]);

      useDocumentStore.getState().undo();

      expect(shared()).toEqual([regild(5)]);
    });
  });

  describe("as something is done elsewhere", () => {
    it("should have what a palette comes to written where it is defined, and the rest as it was typed", () => {
      const before = text();

      changePalette("shop", () => regild(0x112233FF));

      expect(text()).toBe(before.replace("#F2C14EFF", "#112233FF"));

      changePalette("shop", palette => ({ ...palette, name: "Bank", colors: palette.colors.map(color => color.id === "gold" ? { ...color, name: "amber" } : color) }));

      expect(text()).toBe(before.replace("#F2C14EFF", "#112233FF").replace("\"Los Santos\"", "Bank").replaceAll("$gold", "$amber"));
      expect(undoLabel(useDocumentStore.getState().history)).toBe("Change Los Santos");
    });

    it("should leave a color that is taken from another what it was, with every comment where it stands", () => {
      type("  $ink: #10141FFF;\n", "  $ink: #10141FFF;\n  $sun: $gold; // as warm\n");
      goTo("// Mine");

      const before = text();

      changePalette("shop", palette => ({ ...palette, colors: palette.colors.map(color => color.id === "gold" ? { ...color, name: "amber" } : color) }));

      expect(text()).toBe(before.replaceAll("$gold", "$amber"));

      changePalette("shop", palette => ({ ...palette, colors: palette.colors.map(color => color.id === "gold" ? { ...color, color: 0x112233FF } : color) }));

      expect(text()).toBe(before.replaceAll("$gold", "$amber").replace("#F2C14EFF", "#112233FF").replace("$sun: $amber", "$sun: #F2C14EFF"));
    });

    it("should have a palette that comes in with a color written under the name, and go with the last thing that follows it", () => {
      const bank = makePalette("bank", { gold: 0xFF, vault: 0x5FD3A1FF }, "Bank");
      const before = text();

      keepPalettes(bank);
      useDocumentStore.getState().change("Change color", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "a" ? { ...textdraw, color: 0xFF, named: { color: { palette: "bank", color: "gold" } } } : textdraw) }));

      expect(present().palettes.map(({ id }) => id)).toEqual(["shop", "bank"]);
      expect(text()).toContain("  $ink: #10141FFF;\n}\n\n@palette Bank {\n  $gold: #000000FF;\n  $vault: #5FD3A1FF;\n}\n\n// Mine\n");
      expect(text()).toContain("  color: $Bank.gold;");
      expect(text()).toContain("  color: $Los_Santos.gold 128;");

      useDocumentStore.getState().change("Change color", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "a" ? { ...textdraw, color: 0x01020304 } : textdraw) }));

      expect(text()).toBe(before.replace("color: $gold;", "color: #01020304;").replace("$gold 128", "$Los_Santos.gold 128"));
    });

    it("should leave the text alone where the browser does something to a palette the project does not use", () => {
      const before = text();
      const bank = makePalette("bank", { vault: 5 }, "Bank");

      keepPalettes(bank);
      changePalette("bank", palette => ({ ...palette, name: "Vault" }));

      expect(text()).toBe(before);
      expect(useSheetStore.getState().said?.document).toBe(present());

      useDocumentStore.getState().undo();

      expect(text()).toBe(before);
    });
  });

  describe("as a project is opened", () => {
    /**
     * @description
     * Open a document with the text it was kept with
     *
     * @param source - The text
     * @param document - The document
     */
    const open = (source: string, document: ReturnType<typeof present>): void => {
      stops.at(-1)?.();
      useSheetStore.getState().open(source);
      useDocumentStore.getState().open(document);
      stops = [...stops.slice(0, -1), watchSheet()];
    };

    it("should be those of the document, with nothing said of it", () => {
      const [source, document] = [text(), present()];

      open(source, document);

      expect(text()).toBe(source);
      expect(useSheetStore.getState().note).toBeNull();
      expect(present()).toBe(document);
    });

    it("should be given to a document that an older editor took them out of, for every color that still has the number", () => {
      const [source, { palettes: _palettes, textdraws, ...document }] = [text(), present()];
      const old = createDocument({ ...document, textdraws: textdraws.map(({ named: _named, ...textdraw }, index) => index === 1 ? { ...textdraw, color: 0xFF0000FF } : textdraw) });

      open(source.replace("color: $gold 128", "color: #FF0000FF"), old);

      expect(present().palettes).toEqual([SHOP]);
      expect(draw()).toMatchObject(GILDED);
      expect(draw(1)).toMatchObject({ color: 0xFF0000FF, named: { boxColor: follow("ink") } });
      expect(useDocumentStore.getState().history.past).toEqual([]);
      expect(useSheetStore.getState().note).toBeNull();
    });

    it("should be brought to those of the document where the two differ, under the ids that has, and tell that", () => {
      const [source, document] = [text(), present()];

      open(source.replace("#F2C14EFF", "#111111FF"), document);

      expect(present()).toBe(document);
      expect(text()).toBe(source);
      expect(useSheetStore.getState().note).not.toBeNull();
    });
  });
});
