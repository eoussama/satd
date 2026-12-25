import { createDocument, createTextDraw, DocumentError } from "@satd/model";
import { describe, expect, it } from "vitest";

import { createProject, parseProject, serializeProject } from "./project.helper.ts";



const DOCUMENT = createDocument({
  name: "Speedometer",
  textdraws: [
    createTextDraw({ id: "a", name: "Frame" }),
    createTextDraw({ id: "b", name: "Needle" }),
    createTextDraw({ id: "c", name: "Speed" }),
  ],
});

describe("a project", () => {
  describe("created", () => {
    it("should hold the document and what is hidden and locked beside it", () => {
      const project = createProject(DOCUMENT, ["b"], ["a", "c"]);

      expect(project.version).toBe(1);
      expect(project.document).toBe(DOCUMENT);
      expect(project.editor).toEqual({ hidden: ["b"], locked: ["a", "c"] });
    });

    it("should have nothing hidden and nothing locked unless told", () => {
      expect(createProject(DOCUMENT).editor).toEqual({ hidden: [], locked: [] });
    });

    it("should list the ids in the order of the document, each once", () => {
      expect(createProject(DOCUMENT, new Set(["c", "a"]), ["b", "b"]).editor).toEqual({ hidden: ["a", "c"], locked: ["b"] });
    });

    it("should leave out the id of a TextDraw the document does not have", () => {
      expect(createProject(DOCUMENT, ["gone", "a"], ["gone"]).editor).toEqual({ hidden: ["a"], locked: [] });
    });
  });

  describe("written and read back", () => {
    it("should come back as it was", () => {
      const project = createProject(DOCUMENT, ["b"], ["a"]);
      const [error, read] = parseProject(serializeProject(project));

      expect(error).toBeNull();
      expect(read).toEqual(project);
    });

    it("should keep the editor's part beside the document and out of it", () => {
      const written = JSON.parse(serializeProject(createProject(DOCUMENT, ["b"], ["a"]))) as Record<string, unknown>;

      expect(Object.keys(written)).toEqual(["version", "document", "editor"]);
      expect(written.document).toEqual(JSON.parse(JSON.stringify(DOCUMENT)));
    });
  });

  describe("read from text that is not trusted", () => {
    it("should refuse what is not JSON, and what is not an object", () => {
      expect(parseProject("{")[0]).toBeInstanceOf(Error);
      expect(parseProject("[]")[0]).toBeInstanceOf(Error);
      expect(parseProject("null")[0]).toBeInstanceOf(Error);
    });

    it("should refuse another version of the format", () => {
      const [error, project] = parseProject(JSON.stringify({ ...createProject(DOCUMENT), version: 2 }));

      expect(error?.message).toContain("version");
      expect(project).toBeNull();
    });

    it("should refuse a project whose document the model cannot read, and say what the model says", () => {
      const [error] = parseProject(JSON.stringify({ version: 1, document: { ...DOCUMENT, name: 7 }, editor: {} }));
      const [missing] = parseProject(JSON.stringify({ version: 1 }));

      expect(error).toBeInstanceOf(DocumentError);
      expect(error?.message).toContain("name");
      expect(missing).toBeInstanceOf(DocumentError);
    });

    it("should take a missing or broken editor's part as nothing hidden and nothing locked", () => {
      const [, missing] = parseProject(JSON.stringify({ version: 1, document: DOCUMENT }));
      const [, broken] = parseProject(JSON.stringify({ version: 1, document: DOCUMENT, editor: { hidden: "a", locked: 4 } }));

      expect(missing?.editor).toEqual({ hidden: [], locked: [] });
      expect(broken?.editor).toEqual({ hidden: [], locked: [] });
    });

    it("should leave out of the editor's part what is not an id of the document", () => {
      const [, project] = parseProject(JSON.stringify({ version: 1, document: DOCUMENT, editor: { hidden: ["a", 3, "gone"], locked: [null, "c"] } }));

      expect(project?.editor).toEqual({ hidden: ["a"], locked: ["c"] });
    });
  });
});
