import { createDocument, createTextDraw, toWrittenDocument } from "@satd/model";
import { EPawnArgument, EPawnProperty, EPawnTarget } from "@satd/pawn";
import { EAxis } from "@satd/snap";
import { ZOOM_MAX } from "@satd/viewport";
import { describe, expect, it } from "vitest";

import { createCustom } from "../../test/custom.ts";
import { DEFAULT_EXPORT_SETTINGS, DEFAULT_PAWN_SETTINGS } from "../consts/export.const.ts";
import { PREFAB_REACH } from "../consts/prefab.const.ts";
import { CAMERA_REACH } from "../consts/project.const.ts";
import { SCREEN_MAX, SCREEN_MIN } from "../consts/screen.const.ts";
import { EBackground } from "../enums/background.enum.ts";
import { getGuides, withGuides } from "../guide/keep.helper.ts";
import { createProject, parseProject, readProjectValue, serializeProject } from "./project.helper.ts";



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
    it("should hold the document, and beside it what is hidden and locked, the target screen, the camera, the background and the hover color", () => {
      const background = { kind: EBackground.COLOR, color: 0x736FEEFF };
      const project = createProject(DOCUMENT, { hidden: ["b"], locked: ["a", "c"], screen: { width: 1280, height: 720 }, camera: { x: -40, y: 12, zoom: 2 }, background, hoverColor: 0xFF000080 });

      expect(project.version).toBe(1);
      expect(project.document).toBe(DOCUMENT);
      expect(project.editor).toEqual({ hidden: ["b"], locked: ["a", "c"], screen: { width: 1280, height: 720 }, camera: { x: -40, y: 12, zoom: 2 }, background, hoverColor: 0xFF000080, customs: [], export: null, sheet: null });
    });

    it("should keep the name of the picture of San Andreas it is laid over, one this version does not have included, and no name that is none", () => {
      const read = (scene: unknown): unknown => parseProject(JSON.stringify({ version: 1, document: DOCUMENT, editor: { background: { kind: "picture", color: 255, scene } } }))[1]?.editor.background;

      expect(read("desert")).toEqual({ kind: EBackground.PICTURE, color: 0xFF, scene: "desert" });
      expect(read("liberty-city")).toEqual({ kind: EBackground.PICTURE, color: 0xFF, scene: "liberty-city" });
      expect([read(""), read(7), read("x".repeat(65)), read(null)]).toEqual(Array.from({ length: 4 }).fill({ kind: EBackground.PICTURE, color: 0xFF }));
    });

    it("should have nothing hidden, nothing locked, no screen, no camera, no background, no hover color, no custom model and nothing said of how it is exported unless told", () => {
      expect(createProject(DOCUMENT).editor).toEqual({ hidden: [], locked: [], screen: null, camera: null, background: null, hoverColor: null, customs: [], export: null, sheet: null });
    });

    it("should list the ids in the order of the document, each once", () => {
      expect(createProject(DOCUMENT, { hidden: new Set(["c", "a"]), locked: ["b", "b"] }).editor).toMatchObject({ hidden: ["a", "c"], locked: ["b"] });
    });

    it("should leave out the id of a TextDraw the document does not have", () => {
      expect(createProject(DOCUMENT, { hidden: ["gone", "a"], locked: ["gone"] }).editor).toMatchObject({ hidden: ["a"], locked: [] });
    });
  });

  describe("how it is exported", () => {
    const read = { a: { setters: [EPawnProperty.FONT], arguments: { [EPawnArgument.X]: { source: "HUD_X", value: 0 } } } };

    it("should be said once something was asked for, and come back as it was", () => {
      const settings = { pawn: { ...DEFAULT_PAWN_SETTINGS, target: EPawnTarget.SAMP, functions: true }, picture: { scale: 3, background: false, hud: false }, read };
      const project = createProject(DOCUMENT, { export: settings });

      expect(project.editor.export).toEqual(settings);
      expect(parseProject(serializeProject(project))[1]).toEqual(project);
    });

    it("should not be said of a project that is exported as every new one is", () => {
      expect(createProject(DOCUMENT, { export: DEFAULT_EXPORT_SETTINGS }).editor.export).toBeNull();
      expect(createProject(DOCUMENT, { export: { ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_PAWN_SETTINGS } } }).editor.export).toBeNull();
    });

    it("should leave out what was read of a TextDraw the document does not have", () => {
      const both = { ...read, gone: read.a };

      expect(createProject(DOCUMENT, { export: { ...DEFAULT_EXPORT_SETTINGS, read: both } }).editor.export?.read).toEqual(read);
      expect(createProject(DOCUMENT, { export: { ...DEFAULT_EXPORT_SETTINGS, read: { gone: read.a } } }).editor.export).toBeNull();
    });
  });

  describe("the guides that lie over it", () => {
    const GUIDED = withGuides(DOCUMENT, [{ id: "one", axis: EAxis.X, position: 320 }, { id: "two", axis: EAxis.Y, position: 100.5 }]);

    it("should be said by where they are, beside the document and not in it", () => {
      const project = createProject(GUIDED);

      expect(project.editor.guides).toEqual([{ axis: "x", position: 320 }, { axis: "y", position: 100.5 }]);
      expect(Object.keys((JSON.parse(serializeProject(project)) as { document: object }).document)).toEqual(["version", "name", "textdraws"]);
    });

    it("should be there again on the document that is read, wherever that is opened", () => {
      const [, read] = parseProject(serializeProject(createProject(GUIDED)));

      expect(read === null ? null : getGuides(read.document)).toMatchObject([{ axis: EAxis.X, position: 320 }, { axis: EAxis.Y, position: 100.5 }]);
      expect(read).toEqual(createProject(GUIDED));
    });

    it("should be nothing a project without any speaks of, which is written as it was before there were guides", () => {
      expect(serializeProject(createProject(DOCUMENT))).not.toContain("guides");
      expect(parseProject(JSON.stringify({ version: 1, document: DOCUMENT, editor: { guides: "x" } }))[1]?.editor).toEqual(createProject(DOCUMENT).editor);
    });
  });

  describe("written and read back", () => {
    it("should come back as it was", () => {
      const project = createProject(DOCUMENT, { hidden: ["b"], locked: ["a"], screen: { width: 1024, height: 768 }, camera: { x: 100.5, y: -20, zoom: 0.5 } });
      const [error, read] = parseProject(serializeProject(project));

      expect(error).toBeNull();
      expect(read).toEqual(project);
    });

    it("should keep the custom models a project names, and leave out what is none", () => {
      const customs = [{ ...createCustom(-2000), shape: { name: "a.dff", size: 1, hash: "a".repeat(64) }, textures: { name: "a.txd", size: 1, hash: "b".repeat(64) } }];
      const [, project] = parseProject(serializeProject(createProject(DOCUMENT, { customs })));
      const [, broken] = parseProject(JSON.stringify({ version: 1, document: DOCUMENT, editor: { customs: [5, createCustom(-2000)] } }));

      expect(project?.editor.customs).toEqual(customs);
      expect(broken?.editor.customs).toEqual([]);
    });

    it("should keep the editor's part beside the document and out of it", () => {
      const written = JSON.parse(serializeProject(createProject(DOCUMENT, { hidden: ["b"], locked: ["a"] }))) as Record<string, unknown>;

      expect(Object.keys(written)).toEqual(["version", "document", "editor"]);
      expect(written.document).toEqual(JSON.parse(JSON.stringify(toWrittenDocument(DOCUMENT))));
    });
  });

  describe("read from text that is not trusted", () => {
    it("should refuse what is not JSON, and what is not an object", () => {
      expect(parseProject("{")[0]).toBeInstanceOf(Error);
      expect(parseProject("[]")[0]).toBeInstanceOf(Error);
      expect(parseProject("null")[0]).toBeInstanceOf(Error);
    });

    it("should read one that went through a chat, which made other spaces and quotes of its own", () => {
      const project = createProject(DOCUMENT);
      const [, read] = parseProject(serializeProject(project).replace(/^ +/gm, spaces => "\u00A0".repeat(spaces.length)).replace(/"(\w+)":/g, "\u201C$1\u201D:"));

      expect(read).toEqual(project);
    });

    it("should refuse another version of the format", () => {
      const [error, project] = parseProject(JSON.stringify({ ...createProject(DOCUMENT), version: 2 }));

      expect(error?.message).toBe("It was made with a newer version of SATD. Reload to get that version, then try again.");
      expect(parseProject(JSON.stringify({ version: 2 }))[0]?.message).toBe("There is no SATD project in it, or a part of it is missing.");
      expect(project).toBeNull();
    });

    it("should refuse a project whose document the model cannot read, and say where the damage is", () => {
      const [error] = parseProject(JSON.stringify({ version: 1, document: { ...DOCUMENT, name: 7 }, editor: {} }));
      const [several] = parseProject(JSON.stringify({ version: 1, document: { ...DOCUMENT, name: 7, textdraws: [{}] }, editor: {} }));
      const [missing] = parseProject(JSON.stringify({ version: 1 }));

      expect(error?.message).toBe("A part of it is not as SATD writes it (name: expected a string).");
      expect(several?.message).toMatch(/^A part of it is not as SATD writes it \(name: expected a string, and \d+ more\)\.$/);
      expect(missing?.message).toBe("There is no SATD project in it, or a part of it is missing.");
    });

    it("should take a missing or broken editor's part as nothing hidden, nothing locked, no screen, no camera, no background, no hover color and nothing said of how it is exported", () => {
      const [, missing] = parseProject(JSON.stringify({ version: 1, document: DOCUMENT }));
      const [, broken] = parseProject(JSON.stringify({ version: 1, document: DOCUMENT, editor: { hidden: "a", locked: 4, screen: "1080p", camera: [0, 0, 1], background: "blue", hoverColor: "red", customs: { a: 1 } } }));

      expect(missing?.editor).toEqual({ hidden: [], locked: [], screen: null, camera: null, background: null, hoverColor: null, customs: [], export: null, sheet: null });
      expect(broken?.editor).toEqual({ hidden: [], locked: [], screen: null, camera: null, background: null, hoverColor: null, customs: [], export: null, sheet: null });
    });

    it("should read what the screen shows behind the TextDraws, and the color it keeps", () => {
      const background = { kind: EBackground.CHECKERBOARD, color: 0x112233FF };
      const [, project] = parseProject(serializeProject(createProject(DOCUMENT, { background })));

      expect(project?.editor.background).toEqual(background);
    });

    it("should come back with the color what a player points at takes", () => {
      const [, project] = parseProject(serializeProject(createProject(DOCUMENT, { hoverColor: 0xFF000080 })));

      expect(project?.editor.hoverColor).toBe(0xFF000080);
    });

    it("should take a hover color that is no color as none", () => {
      for (const hoverColor of ["0xFF0000FF", -1, 2 ** 32, 1.5, null, [255]]) {
        const [, project] = parseProject(JSON.stringify({ version: 1, document: DOCUMENT, editor: { hoverColor } }));

        expect(project?.editor.hoverColor).toBeNull();
      }
    });

    it("should take a background that shows nothing a screen can show, or keeps no color, as none", () => {
      for (const background of [{ kind: "video", color: 0xFF }, { kind: "color" }, { kind: "color", color: -1 }, { kind: "color", color: 2 ** 32 }, { kind: "color", color: 1.5 }]) {
        const [, project] = parseProject(JSON.stringify({ version: 1, document: DOCUMENT, editor: { background } }));

        expect(project?.editor.background).toBeNull();
      }
    });

    it("should leave out of the editor's part what is not an id of the document", () => {
      const [, project] = parseProject(JSON.stringify({ version: 1, document: DOCUMENT, editor: { hidden: ["a", 3, "gone"], locked: [null, "c"] } }));

      expect(project?.editor).toMatchObject({ hidden: ["a"], locked: ["c"] });
    });

    it("should take a screen that is not a width and a height in numbers as no screen, and bring one that is to a size a screen can have", () => {
      /**
       * @description
       * Read the screen of a project whose editor's part says this of it
       *
       * @param screen - What the project says its screen is
       * @returns The screen as it is read
       */
      const read = (screen: unknown): unknown => parseProject(JSON.stringify({ version: 1, document: DOCUMENT, editor: { screen } }))[1]?.editor.screen;

      expect(read({ width: 1280 })).toBeNull();
      expect(read({ width: "1280", height: 720 })).toBeNull();
      expect(read({ width: 1280, height: 720 })).toEqual({ width: 1280, height: 720 });
      expect(read({ width: 1, height: 1e9 })).toEqual({ width: SCREEN_MIN.width, height: SCREEN_MAX.height });
    });

    it("should take a camera that is not a place and a zoom in numbers as no camera, and keep its zoom within the limits", () => {
      /**
       * @description
       * Read the camera of a project whose editor's part says this of it
       *
       * @param camera - What the project says its camera is
       * @returns The camera as it is read
       */
      const read = (camera: unknown): unknown => parseProject(JSON.stringify({ version: 1, document: DOCUMENT, editor: { camera } }))[1]?.editor.camera;

      expect(read({ x: 0, y: 0 })).toBeNull();
      expect(read({ x: "0", y: 0, zoom: 1 })).toBeNull();
      expect(read({ x: -40, y: 12.5, zoom: 2 })).toEqual({ x: -40, y: 12.5, zoom: 2 });
      expect(read({ x: 0, y: 0, zoom: 1e9 })).toEqual({ x: 0, y: 0, zoom: ZOOM_MAX });
    });

    it("should take a camera farther from the origin than a camera gets as no camera", () => {
      /**
       * @description
       * Write a project whose editor's part says its camera is at a place
       *
       * @param x - How far right of the origin the camera is, in pixels of the target screen
       * @param y - How far below the origin the camera is, in pixels of the target screen
       * @returns The JSON text of the project
       */
      const write = (x: number, y: number): string => JSON.stringify({ version: 1, document: DOCUMENT, editor: { camera: { x, y, zoom: 1 } } });

      expect(parseProject(write(CAMERA_REACH, -CAMERA_REACH))[1]?.editor.camera).toEqual({ x: CAMERA_REACH, y: -CAMERA_REACH, zoom: 1 });
      expect(parseProject(write(CAMERA_REACH + 1, 0))[1]?.editor.camera).toBeNull();
      expect(parseProject(write(0, -CAMERA_REACH - 1))[1]?.editor.camera).toBeNull();
      expect(parseProject(write(1e300, -1e300))[1]?.editor.camera).toBeNull();
    });
  });

  describe("one that is a prefab", () => {
    const prefab = { version: 2000, shaped: 1000, origin: { x: 10, y: 20.5 } };

    it("should say what its copies follow it by, which one that is none says nothing of", () => {
      const project = createProject(createDocument({ name: "Button" }), { prefab });

      expect(parseProject(serializeProject(project))[1]?.editor.prefab).toEqual(prefab);
      expect(createProject(createDocument({ name: "Button" })).editor).not.toHaveProperty("prefab");
      expect(serializeProject(createProject(createDocument({ name: "Button" })))).not.toContain("prefab");
    });

    it("should be a project like any other where what it says of that is none", () => {
      for (const odd of [4, {}, { ...prefab, version: "2000" }, { ...prefab, version: 1e300 }, { ...prefab, version: 20.5 }, { ...prefab, origin: 4 }, { ...prefab, origin: { x: null, y: 1 } }]) {
        const [, project] = readProjectValue({ version: 1, document: createDocument({ name: "Button" }), editor: { prefab: odd } });

        expect(project?.editor).not.toHaveProperty("prefab");
      }

      expect(readProjectValue({ version: 1, document: createDocument({ name: "Button" }), editor: { prefab: { ...prefab, shaped: 9000 } } })[1]?.editor.prefab?.shaped).toBe(2000);
      expect(readProjectValue({ version: 1, document: createDocument({ name: "Button" }), editor: { prefab: { ...prefab, origin: { x: 1e300, y: -3e38 } } } })[1]?.editor.prefab?.origin).toEqual({ x: PREFAB_REACH, y: -PREFAB_REACH });
    });
  });
});
