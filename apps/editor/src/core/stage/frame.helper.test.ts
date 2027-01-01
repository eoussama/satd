import type { IFrame } from "../types/frame.type.ts";

import { createDocument, createTextDraw } from "@satd/model";
import { EAxis } from "@satd/snap";
import { describe, expect, it } from "vitest";

import { TEST_FONT_DATA } from "../../test/fonts.ts";
import { layOut } from "../../test/layout.ts";
import { typed } from "../../test/typing.ts";
import { DEFAULT_BACKGROUND } from "../consts/background.const.ts";
import { DEFAULT_SCREEN } from "../consts/screen.const.ts";
import { DEFAULT_VIEW_OPTIONS } from "../consts/view.const.ts";
import { EBackground } from "../enums/background.enum.ts";
import { EDragKind } from "../enums/drag-kind.enum.ts";
import { ERulerUnit } from "../enums/ruler-unit.enum.ts";
import { EViewMode } from "../enums/view-mode.enum.ts";
import { findStale } from "./frame.helper.ts";



const FRAME: IFrame = {
  document: createDocument({ name: "Untitled" }),
  hidden: new Set<string>(),
  layout: layOut(),
  mode: EViewMode.OUTLINE,
  revision: 0,
  background: DEFAULT_BACKGROUND,
  picture: null,
  hud: [],
  selection: [],
  selectedGroups: [],
  hovered: null,
  hoveredGroup: null,
  locked: new Set<string>(),
  hasHandles: true,
  distances: null,
  drag: null,
  typing: null,
  camera: { x: -40, y: -60, zoom: 0.5 },
  screen: DEFAULT_SCREEN,
  pixels: { width: 944, height: 834 },
  ratio: 1,
  options: { grid: true, rulers: true, guides: true, snapping: true, outline: false, gridSize: 10 },
  guides: [],
  guiding: { hovered: null, moved: null, selected: null },
  rulerUnit: ERulerUnit.CANVAS,
  cursor: { x: 300, y: 200 },
};

const NOTHING = { content: false, client: false, overlay: false };
const ALL = { content: true, client: true, overlay: true };
const BOTH = { content: true, client: false, overlay: true };
const CONTENT = { content: true, client: false, overlay: false };
const OVERLAY = { content: false, client: false, overlay: true };

describe("what of the stage needs redrawing", () => {
  it("should be every canvas when nothing was drawn yet", () => {
    expect(findStale(null, FRAME)).toEqual(ALL);
  });

  it("should be nothing when nothing changed, however many times the stores said something did", () => {
    expect(findStale(FRAME, FRAME)).toEqual(NOTHING);
    expect(findStale(FRAME, { ...FRAME, camera: { ...FRAME.camera }, options: { ...FRAME.options }, cursor: { x: 300, y: 200 } })).toEqual(NOTHING);
  });

  it("should be nothing while the canvases have no pixels to draw on", () => {
    expect(findStale(null, { ...FRAME, pixels: { width: 0, height: 834 } })).toEqual(NOTHING);
    expect(findStale(FRAME, { ...FRAME, pixels: { width: 944, height: 0 } })).toEqual(NOTHING);
  });

  it("should be every canvas when the camera moves or zooms", () => {
    expect(findStale(FRAME, { ...FRAME, camera: { ...FRAME.camera, x: -41 } })).toEqual(ALL);
    expect(findStale(FRAME, { ...FRAME, camera: { ...FRAME.camera, y: 0 } })).toEqual(ALL);
    expect(findStale(FRAME, { ...FRAME, camera: { ...FRAME.camera, zoom: 0.75 } })).toEqual(ALL);
  });

  it("should be every canvas when they change size, or the display changes how many of its pixels a pixel takes", () => {
    expect(findStale(FRAME, { ...FRAME, pixels: { width: 1192, height: 834 } })).toEqual(ALL);
    expect(findStale(FRAME, { ...FRAME, pixels: { width: 944, height: 600 } })).toEqual(ALL);
    expect(findStale(FRAME, { ...FRAME, ratio: 2 })).toEqual(ALL);
  });

  it("should be every canvas when the target screen changes", () => {
    expect(findStale(FRAME, { ...FRAME, screen: { width: 1024, height: 768 } })).toEqual(ALL);
  });

  it("should be the overlay alone when a drag shows something else, and when it is over", () => {
    const drag = { kind: EDragKind.MARQUEE, marquee: { rect: { x: 0, y: 0, width: 10, height: 10 }, ids: [], groups: [] }, guides: null, readout: "" };

    expect(findStale(FRAME, { ...FRAME, drag })).toEqual(OVERLAY);
    expect(findStale({ ...FRAME, drag }, { ...FRAME, drag: { ...drag } })).toEqual(OVERLAY);
    expect(findStale({ ...FRAME, drag }, FRAME)).toEqual(OVERLAY);
    expect(findStale({ ...FRAME, drag }, { ...FRAME, drag })).toEqual(NOTHING);
  });

  it("should be the overlay alone when distances come up or go", () => {
    const distances = { from: { x: 0, y: 0, width: 1, height: 1 }, to: { x: 5, y: 0, width: 1, height: 1 }, isToScreen: false };

    expect(findStale(FRAME, { ...FRAME, distances })).toEqual(OVERLAY);
    expect(findStale({ ...FRAME, distances }, FRAME)).toEqual(OVERLAY);
  });

  it("should be the overlay alone when a text is typed in, its caret moves, comes or goes, or the typing is over", () => {
    const typing = typed("Item", 1);

    expect(findStale(FRAME, { ...FRAME, typing })).toEqual(OVERLAY);
    expect(findStale({ ...FRAME, typing }, { ...FRAME, typing: { ...typing, isLit: false } })).toEqual(OVERLAY);
    expect(findStale({ ...FRAME, typing }, FRAME)).toEqual(OVERLAY);
    expect(findStale({ ...FRAME, typing }, { ...FRAME, typing })).toEqual(NOTHING);
  });

  it("should be the overlay alone when the one selected TextDraw is locked or a tool is taken up, which takes its handles away", () => {
    const one = { ...FRAME, selection: ["a"] };

    expect(findStale(one, { ...one, locked: new Set(["a"]) })).toEqual(OVERLAY);
    expect(findStale(FRAME, { ...FRAME, locked: new Set(["a"]) })).toEqual(NOTHING);
    expect(findStale(one, { ...one, hasHandles: false })).toEqual(OVERLAY);
    expect(findStale(FRAME, { ...FRAME, hasHandles: false })).toEqual(NOTHING);
  });

  it("should be the overlay alone when a group is selected as one, or pointed at", () => {
    expect(findStale({ ...FRAME, selection: ["a"] }, { ...FRAME, selection: ["a"], selectedGroups: ["g"] })).toEqual(OVERLAY);
    expect(findStale(FRAME, { ...FRAME, hoveredGroup: "g" })).toEqual(OVERLAY);
  });

  it("should be the content alone when the TextDraws of the document change", () => {
    const document = { ...FRAME.document, textdraws: [createTextDraw({ id: "a", name: "A" })] };

    expect(findStale(FRAME, { ...FRAME, document })).toEqual(CONTENT);
  });

  it("should be the content alone when the document is laid out anew, as it is for other widths of the glyphs", () => {
    expect(findStale(FRAME, { ...FRAME, layout: layOut([], { data: TEST_FONT_DATA }) })).toEqual(CONTENT);
  });

  it("should be every canvas when the view changes, from outline to the way the game draws and back", () => {
    expect(findStale(FRAME, { ...FRAME, mode: EViewMode.GAME })).toEqual(ALL);
    expect(findStale({ ...FRAME, mode: EViewMode.GAME }, FRAME)).toEqual(ALL);
  });

  it("should be the content alone when textures of the game arrive in the outline view, which draws none of them", () => {
    expect(findStale(FRAME, { ...FRAME, revision: 1 })).toEqual(CONTENT);
  });

  it("should be the content and the client when what shows of the HUD changes, and not the overlay", () => {
    expect(findStale(FRAME, { ...FRAME, hud: [] })).toEqual({ content: true, client: true, overlay: false });
  });

  it("should be both canvases when the content changes in the game view, where the overlay outlines what could not be painted", () => {
    const shown = { ...FRAME, mode: EViewMode.GAME };

    expect(findStale(shown, { ...shown, revision: 1 })).toEqual(BOTH);
    expect(findStale(shown, { ...shown, layout: layOut([], { data: TEST_FONT_DATA }) })).toEqual(BOTH);
    expect(findStale(shown, shown)).toEqual(NOTHING);
  });

  it("should be the content alone when the screen shows something else behind the TextDraws, or another picture", () => {
    expect(findStale(FRAME, { ...FRAME, background: { ...FRAME.background, kind: EBackground.CHECKERBOARD } })).toEqual(CONTENT);
    expect(findStale(FRAME, { ...FRAME, background: { ...FRAME.background, color: 0x010203FF } })).toEqual(CONTENT);
    expect(findStale(FRAME, { ...FRAME, picture: { name: "server.png", width: 1, height: 1, image: {} as CanvasImageSource } })).toEqual(CONTENT);
    expect(findStale(FRAME, { ...FRAME, background: { ...FRAME.background } })).toEqual(NOTHING);
  });

  it("should be nothing when the document is only renamed, since its name is not drawn", () => {
    expect(findStale(FRAME, { ...FRAME, document: { ...FRAME.document, name: "Speedometer" } })).toEqual(NOTHING);
  });

  it("should be the overlay alone when the grid or the rulers come or go", () => {
    expect(findStale(FRAME, { ...FRAME, options: { ...FRAME.options, grid: false } })).toEqual(OVERLAY);
    expect(findStale(FRAME, { ...FRAME, options: { ...FRAME.options, rulers: false } })).toEqual(OVERLAY);
  });

  it("should be the overlay alone when the grid changes size, and nothing while the grid is hidden", () => {
    const hidden = { ...FRAME, options: { ...FRAME.options, grid: false } };

    expect(findStale(FRAME, { ...FRAME, options: { ...FRAME.options, gridSize: 16 } })).toEqual(OVERLAY);
    expect(findStale(hidden, { ...hidden, options: { ...hidden.options, gridSize: 16 } })).toEqual(NOTHING);
  });

  it("should be the overlay alone when a guide comes, goes or moves, and when another is selected, pointed at or moved", () => {
    const guide = { id: "one", axis: EAxis.X, position: 320 };
    const moved = { ...guide, isLost: false, pointer: null };

    expect(findStale(FRAME, { ...FRAME, guides: [guide] })).toEqual(OVERLAY);
    expect(findStale(FRAME, { ...FRAME, guiding: { ...FRAME.guiding, selected: "one" } })).toEqual(OVERLAY);
    expect(findStale(FRAME, { ...FRAME, guiding: { ...FRAME.guiding, hovered: "one" } })).toEqual(OVERLAY);
    expect(findStale(FRAME, { ...FRAME, guiding: { ...FRAME.guiding, moved } })).toEqual(OVERLAY);
    expect(findStale(FRAME, { ...FRAME, guiding: { ...FRAME.guiding } })).toEqual(NOTHING);
  });

  it("should be nothing when snapping is turned on or off, which draws nothing", () => {
    expect(findStale(FRAME, { ...FRAME, options: { ...FRAME.options, snapping: false } })).toEqual(NOTHING);
  });

  it("should be the overlay alone when the rulers count in other units, and nothing while they are hidden", () => {
    const hidden = { ...FRAME, options: { ...FRAME.options, rulers: false } };

    expect(findStale(FRAME, { ...FRAME, rulerUnit: ERulerUnit.PIXELS })).toEqual(OVERLAY);
    expect(findStale(hidden, { ...hidden, rulerUnit: ERulerUnit.PIXELS })).toEqual(NOTHING);
  });

  it("should be the overlay alone when the pointer moves, comes or leaves while the rulers are shown", () => {
    expect(findStale(FRAME, { ...FRAME, cursor: { x: 301, y: 200 } })).toEqual(OVERLAY);
    expect(findStale(FRAME, { ...FRAME, cursor: { x: 300, y: 199 } })).toEqual(OVERLAY);
    expect(findStale(FRAME, { ...FRAME, cursor: null })).toEqual(OVERLAY);
    expect(findStale({ ...FRAME, cursor: null }, FRAME)).toEqual(OVERLAY);
  });

  it("should be nothing when the pointer moves while the rulers are hidden, since nothing shows where it is", () => {
    const hidden = { ...FRAME, options: { ...DEFAULT_VIEW_OPTIONS, rulers: false } };

    expect(findStale(hidden, { ...hidden, cursor: { x: 12, y: 700 } })).toEqual(NOTHING);
    expect(findStale(hidden, { ...hidden, cursor: null })).toEqual(NOTHING);
  });

  it("should be the content and the overlay when the TextDraws change as the pointer moves", () => {
    const document = { ...FRAME.document, textdraws: [createTextDraw({ id: "a", name: "A" })] };

    expect(findStale(FRAME, { ...FRAME, document, cursor: { x: 1, y: 1 } })).toEqual(BOTH);
  });

  it("should be the content alone when a TextDraw is hidden or shown again while none is framed", () => {
    expect(findStale(FRAME, { ...FRAME, hidden: new Set(["a"]) })).toEqual(CONTENT);
  });

  it("should be the overlay alone when the selection changes, or the pointer goes over another TextDraw", () => {
    expect(findStale(FRAME, { ...FRAME, selection: ["a"] })).toEqual(OVERLAY);
    expect(findStale({ ...FRAME, selection: ["a"] }, { ...FRAME, selection: [] })).toEqual(OVERLAY);
    expect(findStale(FRAME, { ...FRAME, hovered: "a" })).toEqual(OVERLAY);
    expect(findStale({ ...FRAME, hovered: "a" }, { ...FRAME, hovered: "b" })).toEqual(OVERLAY);
  });

  it("should be both canvases when the TextDraws change while one is framed, whose frame follows it", () => {
    const document = { ...FRAME.document, textdraws: [createTextDraw({ id: "a", name: "A" })] };
    const selected = { ...FRAME, selection: ["a"] };
    const pointed = { ...FRAME, hovered: "a" };

    expect(findStale(selected, { ...selected, document })).toEqual(BOTH);
    expect(findStale(pointed, { ...pointed, document })).toEqual(BOTH);
    expect(findStale(selected, { ...selected, hidden: new Set(["a"]) })).toEqual(BOTH);
  });
});
