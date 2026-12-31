import type { ITextDraw } from "@satd/model";

import type { ITestClipboard } from "../../test/clipboard.ts";
import type { IToastRecording } from "../../test/toasts.ts";

import { undoLabel } from "@satd/history";
import { createDocument, createTextDraw, serializeDocument } from "@satd/model";
import { EPawnArgument } from "@satd/pawn";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useCursorStore } from "../../state/cursor.state.ts";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { giveClipboard } from "../../test/clipboard.ts";
import { editNest, toNest } from "../../test/groups.ts";
import { GILDED, keepPalettes, makePalette, regild, SHOP } from "../../test/palettes.ts";
import { addSprite } from "../../test/pointer.ts";
import { recordToasts } from "../../test/toasts.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { getSelectedUnits, selectUnits, toGroupUnit, toTextDrawUnit } from "../group/unit.helper.ts";
import { parseProject } from "../project/project.helper.ts";
import { copySelection, cutSelection, pasteFromClipboard, pasteText, readPastePlace, readTextDraws } from "./clipboard.helper.ts";



let clipboard: ITestClipboard;
let toasts: IToastRecording;

/**
 * @description
 * Read the TextDraws of the store's document
 *
 * @returns The TextDraws, in the order of the document
 */
function textdraws(): ReadonlyArray<ITextDraw> {
  return useDocumentStore.getState().history.present.state.textdraws;
}

/**
 * @description
 * Read the name of each TextDraw and where it is
 *
 * @returns The names and the positions, in the order of the document
 */
function places(): Array<string> {
  return textdraws().map(({ name, position }) => `${name} ${position.x} ${position.y}`);
}

describe("the clipboard", () => {
  // A screen of 640 by 448 at a zoom of 1: a canvas unit is a pixel of the stage.
  beforeEach(() => {
    clipboard = giveClipboard();
    toasts = recordToasts();
    useViewStore.setState({ screen: { width: 640, height: 448 }, camera: { x: 0, y: 0, zoom: 1 } });
    addSprite("a", 100, 100, 40, 40);
    addSprite("b", 200, 100, 40, 40);
    addSprite("c", 300, 100, 40, 40);
    useDocumentStore.getState().select(["c", "a"]);
  });

  afterEach(() => {
    toasts.stop();
    vi.unstubAllGlobals();
  });

  it("should say how to paste where the browser lets nobody read the clipboard, before anything was copied in this tab", async () => {
    clipboard.allows = false;
    await pasteFromClipboard();

    expect(textdraws()).toHaveLength(3);
    expect(toasts.toasts.map(toast => toast.description)).toEqual(["The browser does not let SATD read the clipboard. Paste with Ctrl+V."]);
  });

  describe("copying", () => {
    it("should write the selected TextDraws as a project a file could hold, in the order of the document", async () => {
      await copySelection();

      const [error, project] = parseProject(clipboard.text);

      expect(error).toBeNull();
      expect(project?.document.textdraws).toEqual([textdraws()[0], textdraws()[2]]);
      expect(project?.editor.screen).toEqual({ width: 640, height: 448 });
      expect(textdraws()).toHaveLength(3);
    });

    it("should take the palettes along that the colors of what is copied follow, and no others", async () => {
      useDocumentStore.getState().change("Paint", document => ({ ...document, palettes: [SHOP, makePalette("unused", {})], textdraws: document.textdraws.map(textdraw => textdraw.id === "a" ? { ...textdraw, ...GILDED } : textdraw) }));
      await copySelection();

      expect(parseProject(clipboard.text)[1]?.document.palettes).toEqual([SHOP]);

      await copySelection(["c"]);

      expect(clipboard.text).not.toContain("palettes");
    });

    it("should have gold be the gold of the project it is pasted into, and bring the palette along where nobody has it", async () => {
      useDocumentStore.getState().change("Paint", document => ({ ...document, palettes: [SHOP], textdraws: document.textdraws.map(textdraw => textdraw.id === "a" ? { ...textdraw, ...GILDED } : textdraw) }));
      await copySelection(["a"]);

      const read = () => textdraws().map(({ color, named }) => [color, named?.color?.color]);

      useDocumentStore.getState().open(createDocument({ name: "Bank" }));
      pasteText(clipboard.text, null);

      expect(read()).toEqual([[GILDED.color, "gold"]]);

      useDocumentStore.getState().open({ ...createDocument({ name: "Bank" }), palettes: [regild(5)] });
      pasteText(clipboard.text, null);

      expect(read()).toEqual([[5, "gold"]]);

      keepPalettes(regild(6));
      useDocumentStore.getState().open(createDocument({ name: "Bank" }));
      pasteText(clipboard.text, null);

      expect(read()).toEqual([[6, "gold"]]);
      expect(useDocumentStore.getState().history.present.state.palettes).toEqual([regild(6)]);
    });

    it("should say so when the browser does not let it write, and still paste in this tab", async () => {
      clipboard.allows = false;
      await copySelection();

      expect(toasts.toasts.map(toast => toast.type)).toEqual(["error"]);

      await pasteFromClipboard();

      expect(textdraws()).toHaveLength(5);

      // The keys hand over what the clipboard holds, which is something else.
      pasteText("Something else", null);

      expect(textdraws()).toHaveLength(7);
    });

    it("should be what is pasted where the browser lets nobody read the clipboard", async () => {
      await copySelection();
      clipboard.allows = false;
      await pasteFromClipboard();

      expect(textdraws()).toHaveLength(5);
    });

    it("should paste nothing, and say nothing, for whoever leaves the button Safari and Firefox ask with", async () => {
      await copySelection();
      clipboard.allows = false;
      clipboard.hasPermission = false;
      await pasteFromClipboard();

      expect(textdraws()).toHaveLength(3);
      expect(toasts.toasts).toEqual([]);
    });

    it("should be what is pasted, with nothing asked, where the browser did not let the editor write it", async () => {
      clipboard.allows = false;
      clipboard.hasPermission = false;
      await copySelection();
      await pasteFromClipboard();

      expect(textdraws()).toHaveLength(5);
    });

    it("should be what is pasted in a browser that has no way to read the clipboard, and so asks for nothing", async () => {
      await copySelection();
      clipboard.hasPermission = false;
      Object.assign(navigator.clipboard, { readText: undefined });
      await pasteFromClipboard();

      expect(textdraws()).toHaveLength(5);
    });

    it("should be pasted by a hand that is quicker than the clipboard", async () => {
      const copying = copySelection();

      pasteText("Something else", null);
      await copying;

      expect(textdraws()).toHaveLength(5);

      pasteText("Something else", null);

      expect(textdraws()).toHaveLength(5);
    });

    it("should paste the last of two copies while that one is still on its way, though the first has got there", async () => {
      vi.spyOn(navigator.clipboard, "writeText").mockResolvedValueOnce().mockReturnValueOnce(new Promise(() => {}));

      const copying = copySelection();

      useDocumentStore.getState().select(["b"]);
      void copySelection();
      await copying;
      pasteText("What the first copy wrote", null);

      expect(places().slice(3)).toEqual(["b2 208 108"]);
    });
  });

  describe("with groups", () => {
    beforeEach(() => {
      editNest("a", { Card: ["b", { Icon: ["c"] }] }, "d");
    });

    it("should copy a group with all that is in it, and paste it as another group that is selected as one", async () => {
      selectUnits([toGroupUnit("Card")]);
      await copySelection();

      const [, project] = parseProject(clipboard.text);

      expect(toNest(project!.document)).toEqual([{ Card: ["b", { Icon: ["c"] }] }]);

      await pasteFromClipboard();

      expect(toNest()).toEqual(["a", { Card: ["b", { Icon: ["c"] }] }, "d", { "Card 2": ["b2", { "Icon 2": ["c2"] }] }]);
      expect(getSelectedUnits()).toEqual([toGroupUnit("Card 2")]);
      expect(useDocumentStore.getState().history.past).toHaveLength(1);
    });

    it("should copy a TextDraw of a group by itself, without the group", async () => {
      selectUnits([toTextDrawUnit("c"), toTextDrawUnit("a")]);
      await copySelection();
      await pasteFromClipboard();

      expect(toNest().slice(3)).toEqual(["a2", "c2"]);
    });

    it("should paste them in another project under the names they had", async () => {
      selectUnits([toGroupUnit("Card")]);
      await copySelection();

      const { text } = clipboard;

      useProjectStore.setState({ id: "another" });
      editNest("x");
      pasteText(text, null);

      expect(toNest()).toEqual(["x", { Card: ["b", { Icon: ["c"] }] }]);
    });

    it("should paste into the group that was gone into, over what is in there", async () => {
      selectUnits([toTextDrawUnit("b")]);
      await copySelection();
      await pasteFromClipboard();

      expect(toNest()).toEqual(["a", { Card: ["b", { Icon: ["c"] }, "b2"] }, "d"]);
      expect(getSelectedUnits()).toEqual([toTextDrawUnit("b2")]);

      selectUnits([toGroupUnit("Icon")]);
      await copySelection();
      await pasteFromClipboard();

      expect(toNest()).toEqual(["a", { Card: ["b", { Icon: ["c"] }, "b2", { "Icon 2": ["c2"] }] }, "d"]);
      expect(getSelectedUnits()).toEqual([toGroupUnit("Icon 2")]);
    });

    it("should cut a group whole, and give it back in one step", async () => {
      selectUnits([toGroupUnit("Card")]);
      await cutSelection();

      expect(toNest()).toEqual(["a", "d"]);

      await pasteFromClipboard();

      expect(toNest()).toEqual(["a", "d", { Card: ["b", { Icon: ["c"] }] }]);
    });
  });

  it("should take what is cut out of the document as one step, and put it back where it was with its names", async () => {
    await cutSelection();

    expect(places()).toEqual(["b 200 100"]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Cut");

    await pasteFromClipboard();

    expect(places()).toEqual(["b 200 100", "a 100 100", "c 300 100"]);
  });

  describe("pasting", () => {
    it("should add the TextDraws beside where they were copied, with ids and names of their own, and select them", async () => {
      await copySelection();
      await pasteFromClipboard();

      expect(places().slice(3)).toEqual(["a2 108 108", "c2 308 108"]);
      expect(new Set(textdraws().map(textdraw => textdraw.id)).size).toBe(5);
      expect(useDocumentStore.getState().selection).toEqual(textdraws().slice(3).map(textdraw => textdraw.id));
      expect(undoLabel(useDocumentStore.getState().history)).toBe("Paste");

      await pasteFromClipboard();

      expect(places().slice(5)).toEqual(["a3 116 116", "c3 316 116"]);
    });

    it("should put their middle where the pointer is, on a round position", async () => {
      await copySelection();
      useCursorStore.getState().move({ x: 400.3, y: 300.4 });
      await pasteFromClipboard();

      // The two take 240 by 40 units, whose middle is at (220, 120).
      expect(places().slice(3)).toEqual(["a2 280 280", "c2 480 280"]);

      useSettingsStore.getState().setCanvas({ round: false });
      useCursorStore.getState().move({ x: 200.5, y: 400 });
      await pasteFromClipboard();

      expect(places()[5]).toBe("a3 80.5 380");
    });

    it("should put them where the menu was opened, whatever the pointer did since", () => {
      useCursorStore.getState().move({ x: 10, y: 10 });
      useToolStore.getState().openMenu({ x: 400, y: 300 });

      expect(readPastePlace()).toEqual({ x: 400, y: 300 });

      useToolStore.getState().openMenu(null);

      expect(readPastePlace()).toEqual({ x: 10, y: 10 });

      useCursorStore.getState().move(null);

      expect(readPastePlace()).toBeNull();
    });

    it("should have what the code they were imported from computed again, in the project they were copied from alone", async () => {
      const text = { source: "GetLogo()", value: "hud:radardisc" };
      const read = { setters: [], arguments: { [EPawnArgument.X]: { source: "HUD_X", value: 100 }, [EPawnArgument.TEXT]: text } };

      useDocumentStore.getState().change("Set", document => ({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, text: "hud:radardisc" })) }));
      useExportStore.getState().remember({ a: read });
      useDocumentStore.getState().select(["a"]);

      // Cut and pasted where it was, it is what it was, under the id it had.
      await cutSelection();
      pasteText(clipboard.text, null);

      expect(useExportStore.getState().settings.read).toEqual({ a: read });

      // Pasted elsewhere, its place is no longer what the code computed.
      pasteText(clipboard.text, { x: 400, y: 300 });

      expect(useExportStore.getState().settings.read).toEqual({ a: read, a2: { setters: [], arguments: { [EPawnArgument.TEXT]: text } } });

      // The names of another script mean nothing in another project.
      useProjectStore.getState().open("another");
      pasteText(clipboard.text, { x: 500, y: 300 });

      expect(Object.keys(useExportStore.getState().settings.read)).toEqual(["a", "a2"]);
    });

    it("should not pile them up when they are pasted again in the same place", async () => {
      await copySelection();
      pasteText(clipboard.text, { x: 400, y: 300 });
      pasteText(clipboard.text, { x: 400, y: 300 });

      expect(places().slice(3)).toEqual(["a2 280 280", "c2 480 280", "a3 288 288", "c3 488 288"]);
    });

    it("should take a document alone, and leave everything as it is for any other text", async () => {
      const { history } = useDocumentStore.getState();

      pasteText("Hello", null);
      pasteText("{}", null);
      pasteText(serializeDocument(createDocument({ name: "Empty" })), null);
      await vi.waitFor(() => expect(toasts.toasts).toHaveLength(3));

      expect(useDocumentStore.getState().history).toBe(history);
      expect(toasts.toasts.map(toast => toast.description)).toEqual(Array.from({ length: 3 }).fill("There are no TextDraws on the clipboard."));

      pasteText(serializeDocument(createDocument({ name: "One", textdraws: [createTextDraw({ id: "z", name: "z" })] })), null);

      expect(places().at(-1)).toBe("z 0 0");
      expect(readTextDraws("nothing")).toEqual([null, { groups: [], palettes: [], textdraws: [] }]);
    });

    it("should take TextDraws that went through a chat, which changed their spaces and their quotes", async () => {
      await copySelection();

      const changed = clipboard.text.replace(/^ +/gm, spaces => "\u00A0".repeat(spaces.length)).replace(/"([^"]*)"/g, "\u201C$1\u201D");

      expect(() => JSON.parse(changed) as unknown).toThrow();
      expect(readTextDraws(changed)).toEqual(readTextDraws(clipboard.text));
    });

    it("should show Pawn code that creates TextDraws in the dialog that imports, and change nothing", async () => {
      const { history } = useDocumentStore.getState();

      pasteText("a = TextDrawCreate(1.0, 2.0, \"hi\");", null);

      await vi.waitFor(() => expect(useDialogStore.getState().dialog).toBe(EDialog.IMPORT_PAWN));
      expect(useDocumentStore.getState().history).toBe(history);
      expect(toasts.toasts).toEqual([]);
    });

    it("should give the TextDraws of a text names that are free, whatever ends its lines, and be taken back in one step", async () => {
      const { history } = useDocumentStore.getState();

      pasteText("@name \"HUD\";\r\n\r\n@group speedometer {\r\n  origin: 500 372;\r\n\r\n  a { text: \"128\"; position: 84 2; }\r\n  unit { text: \"km/h\"; position: 94 11; }\r\n}\r\n", { x: 10, y: 10 });

      await vi.waitFor(() => expect(textdraws()).toHaveLength(5));

      expect(places().slice(3)).toEqual(["a2 584 374", "unit 594 383"]);
      expect(useDocumentStore.getState().selection).toHaveLength(2);
      expect(undoLabel(useDocumentStore.getState().history)).toBe("Paste");
      expect(toasts.toasts).toEqual([]);

      useDocumentStore.getState().undo();

      expect(useDocumentStore.getState().history.present).toBe(history.present);
    });

    it("should put palettes that are written as text among those of the browser, as one step, and leave the TextDraws as they are", async () => {
      const before = textdraws();
      const paste = async (text: string): Promise<string | undefined> => {
        const { length } = toasts.toasts;

        pasteText(text, null);
        await vi.waitFor(() => expect(toasts.toasts.length).toBeGreaterThan(length));

        return toasts.toasts.at(-1)?.description;
      };

      expect(await paste("@palette \"Los Santos\" {\n  $gold: #F2C14EFF;\n}\n")).toBe("Added Los Santos to the palettes of this browser.");
      expect(usePaletteStore.getState().palettes).toEqual([{ id: expect.any(String), name: "Los Santos", colors: [{ id: "gold", name: "gold", color: 0xF2C14EFF }] }]);
      expect(textdraws()).toBe(before);
      expect(undoLabel(useDocumentStore.getState().history)).toBe("Add Los Santos");
      expect(await paste("@palette \"Los Santos\" {\n  $gold: #F2C14EFF;\n}\n")).toBe("This browser has Los Santos already.");
      expect(await paste("@palette \"Los Santos\" { $gold: red; }\n@palette \"\" { $ink: black; }")).toBe("Added 2 palettes to this browser.");
      expect(usePaletteStore.getState().palettes.map(({ name }) => name)).toEqual(["Los Santos", "Los Santos 2", "Palette 1"]);
    });

    it("should add the TextDraws of the text of a document where they were written, as one step, also from the answer of a chat", async () => {
      const { history } = useDocumentStore.getState();
      const before = places().length;

      pasteText("Here it is:\n\n```text\n$left: 30;\n\n@group bank {\n  origin: 10 20;\n  title { text: \"Bank\"; position: $left 5; }\n}\nlogo { font: 4; }\n```\nTell me more.", { x: 500, y: 300 });
      await vi.waitFor(() => expect(places()).toHaveLength(before + 2));

      expect(places().slice(before)).toEqual(["title 40 25", "logo 0 0"]);
      expect(useDocumentStore.getState().selection).toHaveLength(2);
      expect(toasts.toasts).toEqual([]);

      useDocumentStore.getState().undo();

      expect(useDocumentStore.getState().history.present).toBe(history.present);
    });

    it("should call an empty document nobody named what the text of a screen is called, in the step that brings the screen", async () => {
      const read = (): string => useDocumentStore.getState().history.present.state.name;

      useDocumentStore.getState().open(createDocument({ name: "Untitled 2" }));
      pasteText("Here it is:\n\n```text\n@name \"Bank\";\n\ntitle { text: \"Bank\"; position: 320 100; }\n```", null);
      await vi.waitFor(() => expect(places()).toEqual(["title 320 100"]));

      expect(read()).toBe("Bank");
      expect(useDocumentStore.getState().history.past).toHaveLength(1);

      useDocumentStore.getState().undo();

      expect(read()).toBe("Untitled 2");
      expect(places()).toEqual([]);

      useDocumentStore.getState().open(createDocument({ name: "Shop" }));
      pasteText("@name \"Bank\";\ntitle { text: \"Bank\"; position: 320 100; }", null);
      await vi.waitFor(() => expect(places()).toHaveLength(1));

      expect(read()).toBe("Shop");
    });

    it("should not give a document the name of the one some TextDraws were copied from on the canvas", async () => {
      const { name } = useDocumentStore.getState().history.present.state;

      useDocumentStore.getState().change("Rename project", document => ({ ...document, name: "Bank" }));
      await copySelection();
      useDocumentStore.getState().open(createDocument({ name }));
      pasteText(clipboard.text, null);

      expect(places()).toHaveLength(2);
      expect(useDocumentStore.getState().history.present.state.name).toBe(name);
    });

    it("should not add those of a text to another project that is gone to before it is read, and say so", async () => {
      const before = places();
      const { id, open } = useProjectStore.getState();

      pasteText("title { text: \"Bank\"; position: 320 100; }", null);
      open("another");
      await vi.waitFor(() => expect(toasts.toasts).toHaveLength(1));

      expect(places()).toEqual(before);
      expect(toasts.toasts[0]?.description).toBe("Nothing was pasted. Another project was gone to before the text was read.");

      open(id);
    });

    it("should tell that some of the text could not be read, and take no other text with braces for one", async () => {
      const before = places().length;

      pasteText("title { text: \"Bank\"; position: 320 100; width: 30; }", null);
      await vi.waitFor(() => expect(places()).toHaveLength(before + 1));

      expect(toasts.toasts.map(toast => toast.description)).toEqual(["Some of the text could not be read. Paste it in the Text panel to see what is wrong with it."]);

      pasteText("switch (a) { case 1: b(); }", null);
      await vi.waitFor(() => expect(toasts.toasts).toHaveLength(2));

      expect(places()).toHaveLength(before + 1);
    });

    it("should say why a project or a document it cannot read is not pasted, such as one of another version", async () => {
      await copySelection();

      const { history } = useDocumentStore.getState();
      const project = JSON.parse(clipboard.text) as { readonly document: object };

      pasteText(JSON.stringify({ ...project, version: 2 }), null);
      pasteText(JSON.stringify({ ...project.document, version: 2 }), null);

      expect(useDocumentStore.getState().history).toBe(history);
      expect(toasts.toasts.map(toast => toast.description)).toEqual([
        "The TextDraws on the clipboard could not be pasted. It was made with a newer version of SATD. Reload to get that version, then try again.",
        "The TextDraws on the clipboard could not be pasted. It was made with a newer version of SATD. Reload to get that version, then try again.",
      ]);
    });
  });
});
