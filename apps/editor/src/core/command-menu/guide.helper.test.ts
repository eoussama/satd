import { EAxis } from "@satd/snap";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useGuideStore } from "../../state/guide.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { layGuides, readPlaces } from "../../test/guides.ts";
import { countSteps, findRow, toRows } from "../../test/menu.ts";
import { GUIDE_LEVELS } from "../consts/guide.const.ts";
import { EViewOption } from "../enums/view-option.enum.ts";
import { listGuideItems } from "./guide.helper.ts";
import { findLevel, ROOT_PAGE } from "./root.helper.ts";



beforeEach(() => useViewStore.getState().resizeStage({ x: 0, y: 0, width: 1000, height: 800 }));

describe("a new guide, from the command menu", () => {
  it("should have a level of its own, which offers the middle and the edges of the screen", () => {
    const page = findLevel(GUIDE_LEVELS[EAxis.Y]);

    expect(page).toMatchObject({ title: "New horizontal guide", placeholder: "Y in canvas units" });
    expect(toRows(page!.list("")).map(row => [row.title, row.value])).toEqual([["224", "Middle of the screen"], ["0", "Top edge"], ["448", "Bottom edge"]]);
    expect(page!.list("").note).toBe("Type a number, as in 120");
    expect(toRows(findLevel(GUIDE_LEVELS[EAxis.X])!.list("")).map(row => row.title)).toEqual(["320", "0", "640"]);
  });

  it("should be put at the place that is typed, as one step", () => {
    const [row] = toRows(findLevel(GUIDE_LEVELS[EAxis.X])!.list("-12.5"));

    expect(row?.title).toBe("Put it at -12.5");

    row?.run?.();

    expect(readPlaces()).toEqual(["x -12.5"]);
    expect(countSteps()).toBe(1);
  });

  it("should show on the canvas as its place is typed, and leave nothing behind when that is given up", () => {
    const page = findLevel(GUIDE_LEVELS[EAxis.X])!;
    const stop = page.trial!();

    toRows(page.list("100"))[0]?.show?.();

    expect(useGuideStore.getState().moved).toEqual({ id: null, axis: EAxis.X, position: 100, isLost: false, pointer: null });

    stop();

    expect(useGuideStore.getState().moved).toBeNull();
    expect(countSteps()).toBe(0);
  });

  it("should be made from its name and its place typed in one go", () => {
    toRows(ROOT_PAGE.list("new vertical guide 120"))[0]?.run?.();

    expect(readPlaces()).toEqual(["x 120"]);
  });

  it("should be listed once for its name, as something that opens a level", () => {
    const rows = toRows(ROOT_PAGE.list("new horizontal guide")).filter(row => row.title === "New horizontal guide");

    expect(rows).toHaveLength(1);
    expect(rows[0]?.open?.().title).toBe("New horizontal guide");
  });
});

describe("the guides, in the command menu", () => {
  it("should be listed by where they are, the level ones first and each from the start of its axis", () => {
    layGuides([EAxis.X, 320], [EAxis.Y, 200], [EAxis.X, 20], [EAxis.Y, 100]);

    expect(listGuideItems().map(item => item.title)).toEqual(["Horizontal guide at 100", "Horizontal guide at 200", "Vertical guide at 20", "Vertical guide at 320"]);
    expect(toRows(ROOT_PAGE.list("vertical guide at 320"))[0]?.id).toBe("guide:x320");
  });

  it("should each be gone to: selected, shown where it was hidden, and brought into view", () => {
    layGuides([EAxis.X, 320], [EAxis.Y, 5000]);
    useViewStore.getState().toggleOption(EViewOption.GUIDES);
    findRow(listGuideItems(), "guide:x320").run?.();

    const { camera } = useViewStore.getState();

    expect(useGuideStore.getState().selected).toBe("x320");
    expect(useViewStore.getState().options.guides).toBe(true);

    findRow(listGuideItems(), "guide:y5000").run?.();

    expect(useViewStore.getState().camera).not.toBe(camera);
    expect(useViewStore.getState().camera.zoom).toBe(camera.zoom);
  });

  it("should be read again once one was made", () => {
    expect(listGuideItems()).toEqual([]);

    layGuides([EAxis.X, 320]);

    expect(listGuideItems()).toHaveLength(1);

    useDocumentStore.getState().undo();

    expect(listGuideItems()).toEqual([]);
  });
});
