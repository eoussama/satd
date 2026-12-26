import { createDocument } from "@satd/model";
import { EAxis } from "@satd/snap";
import { describe, expect, it, vi } from "vitest";

import { EViewOption } from "../core/enums/view-option.enum.ts";
import { getGuides, withGuides } from "../core/guide/keep.helper.ts";
import { layGuides } from "../test/guides.ts";
import { fillDocument } from "../test/menu.ts";
import { useDocumentStore } from "./document.state.ts";
import { useGuideStore } from "./guide.state.ts";
import { useViewStore } from "./view.state.ts";



/**
 * @description
 * Read which guide is selected
 *
 * @returns Its id, or null when none is
 */
function selected(): string | null {
  return useGuideStore.getState().selected;
}

describe("the guide store", () => {
  it("should start with no guide selected, pointed at or moved", () => {
    expect(useGuideStore.getState()).toMatchObject({ selected: null, hovered: null, moved: null });
  });

  it("should select a guide in the place of the TextDraws, and tell nobody of the one it was", () => {
    fillDocument({ id: "a" });
    layGuides([EAxis.X, 320]);
    useDocumentStore.getState().select(["a"]);
    useGuideStore.getState().select("x320");

    expect(selected()).toBe("x320");
    expect(useDocumentStore.getState().selection).toEqual([]);

    const listener = vi.fn();
    const stop = useGuideStore.subscribe(listener);

    useGuideStore.getState().select("x320");
    useGuideStore.getState().hover(null);
    useGuideStore.getState().show(null);
    stop();

    expect(listener).not.toHaveBeenCalled();
  });

  it("should let go of the guide as a TextDraw is selected, and leave the TextDraws selected as no guide is", () => {
    fillDocument({ id: "a" });
    layGuides([EAxis.X, 320]);
    useGuideStore.getState().select("x320");
    useDocumentStore.getState().select(["a"]);

    expect(selected()).toBeNull();

    useGuideStore.getState().select(null);

    expect(useDocumentStore.getState().selection).toEqual(["a"]);
  });

  it("should select what a step changed, as it is made, taken back and done again", () => {
    layGuides([EAxis.X, 320], [EAxis.Y, 100]);
    useDocumentStore.getState().change("Move guide", document => withGuides(document, getGuides(document).map(guide => guide.id === "y100" ? { ...guide, position: 120 } : guide)));

    expect(selected()).toBe("y100");

    useGuideStore.getState().select("x320");
    useDocumentStore.getState().undo();

    expect(selected()).toBe("y100");

    useGuideStore.getState().select(null);
    useDocumentStore.getState().redo();

    expect(selected()).toBe("y100");
  });

  it("should select none of several that come back at once, and let go of one that is gone", () => {
    layGuides([EAxis.X, 320], [EAxis.Y, 100]);
    useGuideStore.getState().select("x320");
    useDocumentStore.getState().change("Remove all guides", document => withGuides(document, []));

    expect(selected()).toBeNull();

    useDocumentStore.getState().undo();

    expect(selected()).toBeNull();
  });

  it("should give what was selected before a step back to the TextDraws as it is taken back", () => {
    fillDocument({ id: "a" });
    useDocumentStore.getState().select(["a"]);
    useDocumentStore.getState().change("Add guide", document => withGuides(document, [{ id: "one", axis: EAxis.X, position: 320 }]), null, []);

    expect(selected()).toBe("one");

    useDocumentStore.getState().undo();

    expect(selected()).toBeNull();
    expect(useDocumentStore.getState().selection).toEqual(["a"]);
  });

  it("should keep the guide that is selected through a change of the document that is about something else", () => {
    layGuides([EAxis.X, 320]);
    useGuideStore.getState().select("x320");
    useDocumentStore.getState().change("Rename", document => ({ ...document, name: "HUD" }));

    expect(selected()).toBe("x320");
  });

  it("should select no guide of another project that is opened", () => {
    layGuides([EAxis.X, 320]);
    useDocumentStore.getState().open(withGuides(createDocument({ name: "Another" }), [{ id: "one", axis: EAxis.X, position: 320 }]));

    expect(selected()).toBeNull();
  });

  it("should let go of the guide as the guides are hidden", () => {
    layGuides([EAxis.X, 320]);
    useGuideStore.getState().select("x320");
    useGuideStore.getState().hover("x320");
    useViewStore.getState().toggleOption(EViewOption.GUIDES);

    expect(useGuideStore.getState()).toMatchObject({ selected: null, hovered: null });
  });
});
