import { buildDisplayList } from "@satd/layout";
import { createDocument, createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { TEST_FONT_DATA } from "../../test/fonts.ts";
import { leaveFor } from "../../test/tabs.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { readScreenLayout } from "./screen.helper.ts";



/**
 * @description
 * Add a text TextDraw to the document being edited
 *
 * @param id - Its id
 */
function add(id: string): void {
  useDocumentStore.getState().change("Add", document => addTextDraw(document, createTextDraw({ id, name: id, text: "Hello world" })));
}

describe("the layout of the document being edited", () => {
  it("should be what the game paints for the document on the target screen, with the widths in force", () => {
    add("a");
    add("b");

    const { history } = useDocumentStore.getState();
    const { screen } = useViewStore.getState();
    const { data } = useGameStore.getState();

    expect(readScreenLayout().list).toEqual(buildDisplayList(history.present.state.textdraws, data, screen));
    expect(readScreenLayout().screen).toEqual(screen);
    expect(readScreenLayout().data).toBe(data);
  });

  it("should be the same layout for as long as nothing it is laid out from changes", () => {
    add("a");

    const layout = readScreenLayout();

    useDocumentStore.getState().select(["a"]);
    useViewStore.getState().panBy({ x: 10, y: 10 });

    expect(readScreenLayout()).toBe(layout);
  });

  it("should be another once the TextDraws change", () => {
    add("a");

    const layout = readScreenLayout();

    add("b");

    expect(readScreenLayout()).not.toBe(layout);
    expect(readScreenLayout().layouts.size).toBe(2);
  });

  it("should leave a TextDraw that is hidden out of what the game paints", () => {
    add("a");
    add("b");
    useDocumentStore.getState().setHidden(["a"], true);

    expect(readScreenLayout().list.textdraws.map(textdraw => textdraw.id)).toEqual(["b"]);
    expect(readScreenLayout().layouts.has("a")).toBe(true);
  });

  it("should be laid out for the target screen as it is now", () => {
    add("a");
    useViewStore.getState().setScreen({ width: 640, height: 480 });

    const { textdraws } = useDocumentStore.getState().history.present.state;

    expect(readScreenLayout().list).toEqual(buildDisplayList(textdraws, useGameStore.getState().data, { width: 640, height: 480 }));
  });

  it("should be laid out with the user's own widths once they are in force", () => {
    add("a");

    const before = readScreenLayout();

    useGameStore.setState({ data: TEST_FONT_DATA });

    const { textdraws } = useDocumentStore.getState().history.present.state;

    expect(readScreenLayout()).not.toBe(before);
    expect(readScreenLayout().list).toEqual(buildDisplayList(textdraws, TEST_FONT_DATA, useViewStore.getState().screen));
  });

  it("should go with the tab of its project, and be the same layout as that is gone back to", () => {
    leaveFor(createDocument({ name: "one", textdraws: [createTextDraw({ id: "a", name: "A", text: "Hello world" })] }));
    add("b");

    const layout = readScreenLayout();

    leaveFor(createDocument({ name: "two", textdraws: [createTextDraw({ id: "a", name: "A", text: "Another" })] }));

    expect(readScreenLayout().layouts.size).toBe(1);

    void goToTab("one");

    expect(readScreenLayout()).toBe(layout);
  });
});
