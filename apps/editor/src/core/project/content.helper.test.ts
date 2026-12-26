import { createDocument, createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { DEFAULT_BACKGROUND } from "../consts/background.const.ts";
import { DEFAULT_HOVER_COLOR } from "../consts/play.const.ts";
import { DEFAULT_EDITOR_SETTINGS } from "../consts/settings.const.ts";
import { hashContent, hashText, isSameProject, parseFile, serializeFile } from "./content.helper.ts";
import { createProject } from "./project.helper.ts";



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

  it("should tell texts apart by their hash", () => {
    expect(hashText("a")).toBe(hashText("a"));
    expect(hashText("a")).not.toBe(hashText("b"));
  });
});
