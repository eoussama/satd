import type { IPrefabMark } from "@satd/prefab";

import type { IPawnSettings } from "../types/export.type.ts";
import type { IProject } from "../types/project.type.ts";

import { parseSheet } from "@satd/dsl";
import { createDocument, createTextDraw } from "@satd/model";
import { EPawnTarget } from "@satd/pawn";
import { EAxis } from "@satd/snap";
import { describe, expect, it } from "vitest";

import { GILDED, SHOP } from "../../test/palettes.ts";
import { DEFAULT_BACKGROUND } from "../consts/background.const.ts";
import { DEFAULT_EXPORT_SETTINGS, DEFAULT_PAWN_SETTINGS } from "../consts/export.const.ts";
import { DEFAULT_HOVER_COLOR } from "../consts/play.const.ts";
import { DEFAULT_EDITOR_SETTINGS } from "../consts/settings.const.ts";
import { EPaletteColors } from "../enums/palette-colors.enum.ts";
import { withGuides } from "../guide/keep.helper.ts";
import { hashContent, hashText, isSameProject, parseFile, serializeFile } from "./content.helper.ts";
import { createProject, parseProject, serializeProject } from "./project.helper.ts";



const DOCUMENT = createDocument({ name: "Speedometer", textdraws: [createTextDraw({ id: "a", name: "Frame", letterSize: { x: 0.48, y: 1.12 } })] });

describe("what a project holds", () => {
  describe("written as a file", () => {
    it("should come back as it was, with the id of the project", () => {
      const project = createProject(DOCUMENT, { hidden: ["a"], screen: { width: 1280, height: 720 } });

      expect(parseFile(serializeFile(project, "one"))).toEqual([null, { id: "one", project }]);
    });

    it("should say no id of a project that has none", () => {
      const text = serializeFile(createProject(DOCUMENT), null);

      expect(Object.keys(JSON.parse(text) as object)).toEqual(["version", "document", "editor"]);
      expect(parseFile(text)[1]?.id).toBeNull();
    });

    it("should write numbers the way a person would", () => {
      expect(serializeFile(createProject(DOCUMENT), "one")).toContain("\"x\": 0.48,");
    });

    it("should take an id that can be none as not there", () => {
      const file = JSON.parse(serializeFile(createProject(DOCUMENT), null)) as object;

      for (const id of [7, "", "a b", "../one", "x".repeat(65)]) {
        expect(parseFile(JSON.stringify({ ...file, id }))[1]?.id).toBeNull();
      }
    });

    it("should be refused with what the reader of projects says", () => {
      expect(parseFile("{")[0]?.message).toContain("There is no SATD project in it");
      expect(parseFile(JSON.stringify({ version: 1, id: "one" }))[0]?.message).toContain("There is no SATD project in it");
    });
  });

  describe("held against another", () => {
    it("should be the same whatever its palettes go by, and another one as soon as a color is", () => {
      const sheet = "@palette Main {\n  $accent: #3D8BFFFF;\n}\n\nbuy {\n  text: \"Buy\";\n  color: $accent;\n}\n";
      const read = (id: string, text: string = sheet) => {
        const { document } = parseSheet(text);
        const [palette] = document.palettes;

        return createProject(JSON.parse(JSON.stringify(document).replaceAll(JSON.stringify(palette?.id), JSON.stringify(id))) as typeof document);
      };

      expect(isSameProject(read("1930aceddaac"), read("22965c982f42"))).toBe(true);
      expect(isSameProject(read("1930aceddaac"), read("22965c982f42", sheet.replace("#3D8BFFFF", "#3D8BFF80")))).toBe(false);
    });

    it("should be the same wherever it is looked at from", () => {
      const first = createProject(DOCUMENT, { camera: { x: 1, y: 2, zoom: 3 }, screen: { width: 1280, height: 720 } });
      const second = createProject(DOCUMENT, { screen: { width: 1280, height: 720 } });

      expect(isSameProject(first, second)).toBe(true);
      expect(hashContent(first)).toBe(hashContent(second));
    });

    it("should be the same when one leaves out what the other says it is shown with", () => {
      const said = createProject(DOCUMENT, { screen: { width: 1024, height: 768 }, background: DEFAULT_BACKGROUND });

      expect(isSameProject(createProject(DOCUMENT), said)).toBe(true);
      expect(hashContent(createProject(DOCUMENT))).toBe(hashContent(createProject(DOCUMENT, { screen: DEFAULT_EDITOR_SETTINGS.screen })));
    });

    it("should have the hash it had before a project said what color a player points with, unless that is another than a new one has", () => {
      const project = createProject(DOCUMENT);
      const { hoverColor: _, ...editor } = project.editor;
      const old = { ...project, editor } as typeof project;

      expect(hashContent(createProject(DOCUMENT, { hoverColor: DEFAULT_HOVER_COLOR }))).toBe(hashContent(old));
      expect(hashContent(project)).toBe(hashContent(old));
      expect(hashContent(createProject(DOCUMENT, { hoverColor: 0xFF000080 }))).not.toBe(hashContent(old));
      expect(isSameProject(project, createProject(DOCUMENT, { hoverColor: 0xFF000080 }))).toBe(false);
    });

    it("should differ by the document, what is hidden, the screen and the name", () => {
      const project = createProject(DOCUMENT);

      expect(isSameProject(project, createProject({ ...DOCUMENT, textdraws: [] }))).toBe(false);
      expect(isSameProject(project, createProject({ ...DOCUMENT, name: "Radar" }))).toBe(false);
      expect(isSameProject(project, createProject(DOCUMENT, { hidden: ["a"] }))).toBe(false);
      expect(isSameProject(createProject(DOCUMENT, { screen: { width: 1024, height: 768 } }), createProject(DOCUMENT, { screen: { width: 1280, height: 720 } }))).toBe(false);
    });
  });

  describe("with guides over it", () => {
    const one = { id: "one", axis: EAxis.X, position: 320 };
    const two = { id: "two", axis: EAxis.Y, position: 100 };

    it("should come back from a file with them", () => {
      const project = createProject(withGuides(DOCUMENT, [one, two]));

      expect(parseFile(serializeFile(project, "one"))).toEqual([null, { id: "one", project }]);
    });

    it("should differ by where they are, and not by the order they were made in or by what tells them apart", () => {
      const project = createProject(withGuides(DOCUMENT, [one, two]));

      expect(isSameProject(project, createProject(DOCUMENT))).toBe(false);
      expect(isSameProject(project, createProject(withGuides(DOCUMENT, [one, { ...two, position: 101 }])))).toBe(false);
      expect(isSameProject(project, createProject(withGuides(DOCUMENT, [{ ...two, id: "three" }, one])))).toBe(true);
    });

    it("should have the hash it had before there were guides when it has none", () => {
      // Taken with version 0.1.0, which knew of no guides.
      expect(hashContent(createProject(DOCUMENT))).toBe("faf0af51ef2f2547759e4122a2bf382f68b4a297557bc4e4790ca28e168bbc35");
    });
  });

  describe("with palettes", () => {
    const painted = createDocument({ ...DOCUMENT, palettes: [SHOP], textdraws: DOCUMENT.textdraws.map(textdraw => ({ ...textdraw, ...GILDED })) });

    it("should be written to a file and read back as it was, and to no file where there are none", () => {
      const project = createProject(painted);

      expect(parseFile(serializeFile(project, "one"))).toEqual([null, { id: "one", project }]);
      expect(serializeFile(createProject(DOCUMENT), "one")).not.toMatch(/palette|named/);
    });

    it("should differ by what they are and by what follows them, though every color is the same", () => {
      const free = createDocument({ ...painted, textdraws: painted.textdraws.map(({ named: _named, ...textdraw }) => textdraw) });

      expect(isSameProject(createProject(painted), createProject(createDocument({ ...painted })))).toBe(true);
      expect(isSameProject(createProject(painted), createProject(free))).toBe(false);
      expect(isSameProject(createProject(painted), createProject({ ...painted, palettes: [{ ...SHOP, name: "Bank" }] }))).toBe(false);
    });
  });

  describe("exported as a picture with the HUD", () => {
    const painted = (hud: boolean): IProject => createProject(DOCUMENT, { export: { ...DEFAULT_EXPORT_SETTINGS, picture: { scale: 2, background: true, hud } } });

    it("should have the hash it had before a picture could have it, unless it has", () => {
      // Taken with version 0.1.0, which knew of no HUD.
      expect(hashContent(painted(false))).toBe("cdee98f31b9306940352ae9b334bae6e5cadf68510abef30f3c443bc259ea6c3");
      expect(hashContent(painted(true))).not.toBe(hashContent(painted(false)));
      expect(isSameProject(painted(true), painted(false))).toBe(false);
    });
  });

  describe("with the names of groups in its code", () => {
    const exportedAs = (pawn: Partial<IPawnSettings>): IProject => createProject(DOCUMENT, { export: { ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_PAWN_SETTINGS, ...pawn } } });

    it("should have the hash it had before the code had comments, unless they are off", () => {
      // Taken with version 0.1.0, which wrote none.
      expect(hashContent(exportedAs({ target: EPawnTarget.SAMP }))).toBe("bf88e9c12b50d78196e132c3d71dee7a74a449127214c4d0aef42a9f326f519e");
      expect(hashContent(exportedAs({ target: EPawnTarget.SAMP, comments: false }))).not.toBe(hashContent(exportedAs({ target: EPawnTarget.SAMP })));
    });

    it("should differ by whether it has them", () => {
      expect(isSameProject(exportedAs({ comments: false }), exportedAs({}))).toBe(false);
      expect(isSameProject(exportedAs({ comments: false }), exportedAs({ comments: false }))).toBe(true);
    });
  });

  describe("with the colors of palettes in its code", () => {
    const exportedAs = (pawn: Partial<IPawnSettings>): IProject => createProject(DOCUMENT, { export: { ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_PAWN_SETTINGS, ...pawn } } });

    it("should have the hash it had before there were palettes, and be written as it was, unless they are written by their names", () => {
      const [values, names] = [exportedAs({ target: EPawnTarget.SAMP }), exportedAs({ target: EPawnTarget.SAMP, paletteColors: EPaletteColors.NAMES })];

      // The hash was taken with version 0.1.0. A file of 0.2.0 has these options, in this order.
      expect(hashContent(values)).toBe("bf88e9c12b50d78196e132c3d71dee7a74a449127214c4d0aef42a9f326f519e");
      expect(hashContent(names)).not.toBe(hashContent(values));

      for (const text of [serializeFile(values, null), serializeProject(values)]) {
        const { editor: { export: { pawn } } } = JSON.parse(text) as { editor: { export: { pawn: object } } };

        expect(Object.keys(pawn)).toEqual(["target", "longNames", "setters", "unknownDefaults", "variables", "globalArray", "playerArray", "declarations", "functions", "functionName", "comments", "floatStyle", "decimals", "colorStyle", "accents", "indent", "lineEnding", "keepsArguments", "keepsSetters"]);
      }

      expect(parseProject(serializeProject(names))[1]).toEqual(names);
      expect(parseProject(serializeProject(values))[1]).toEqual(values);
      expect(parseFile(serializeFile(names, "a"))[1]?.project).toEqual(names);
      expect(hashContent(parseFile(serializeFile(names, "a"))[1]!.project)).toBe(hashContent(names));
    });
  });

  it("should be the same as a prefab in another version, and not as one with its corner elsewhere", () => {
    const of = (prefab: IPrefabMark): IProject => createProject(createDocument({ name: "Button" }), { prefab });
    const mark = { version: 2000, shaped: 1000, origin: { x: 10, y: 20 } };

    expect(isSameProject(of(mark), of({ ...mark, version: 5000, shaped: 5000 }))).toBe(true);
    expect(isSameProject(of(mark), of({ ...mark, origin: { x: 11, y: 20 } }))).toBe(false);
    expect(isSameProject(of(mark), createProject(createDocument({ name: "Button" })))).toBe(false);
  });

  it("should tell texts apart by their hash", () => {
    expect(hashText("a")).toBe(hashText("a"));
    expect(hashText("a")).not.toBe(hashText("b"));
  });
});
