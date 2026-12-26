import { createDocument, createTextDraw } from "@satd/model";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { createProjectFile } from "../../test/file.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EAway } from "../enums/away.enum.ts";
import { readProjectMark } from "../project/mark.helper.ts";
import { hasOnlyShown, setOnlyShown } from "../project/shown.helper.ts";
import { onceChanged } from "../utils/at-once.ts";
import { endWork, isUntouched, showOnTab } from "./show.helper.ts";



/**
 * @description
 * Add a TextDraw to the document of the project that is on
 *
 * @param id - The id of the TextDraw
 */
function add(id: string): void {
  useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id.toUpperCase() })));
}

/**
 * @description
 * Show a project with nothing in it under a name
 *
 * @param id - The id of the project, by which it is called
 * @param index - Where its tab goes
 */
function show(id: string, index?: number): void {
  showOnTab(id, () => {
    useSheetStore.getState().open(null);
    useDocumentStore.getState().open(createDocument({ name: id }));
    useProjectStore.getState().settle(readProjectMark(), null);
  }, index);
}

/**
 * @description
 * Read what the tabs are called, from the first to the last
 *
 * @returns The names
 */
function names(): Array<string> {
  return useTabsStore.getState().tabs.map(tab => tab.name);
}

describe("showing a project on its tab", () => {
  afterEach(() => {
    setOnlyShown(null);
    document.body.replaceChildren();
  });

  it("should give a project a tab of its own, and keep the one before with its tab", () => {
    show("one");
    add("a");

    const { history } = useDocumentStore.getState();

    show("two");

    const { tabs } = useTabsStore.getState();

    expect(names()).toEqual(["one", "two"]);
    expect(tabs[0]?.work?.document.history).toBe(history);
    expect(tabs[1]?.work).toBeNull();
    expect(useProjectStore.getState().id).toBe("two");
  });

  it("should have an empty project nobody touched give its tab to the next, however far it was looked around in", () => {
    show("one");
    useViewStore.getState().panBy({ x: 40, y: 10 });

    expect(isUntouched()).toBe(true);

    show("two");

    expect(names()).toEqual(["two"]);
  });

  it("should put the tab where it is asked for", () => {
    show("one");
    add("a");
    show("two");
    add("b");
    show("three", 0);

    expect(names()).toEqual(["three", "one", "two"]);
  });

  it("should show another version of a project in its own place, and keep nothing of the one before", () => {
    show("one");
    add("a");
    show("two");
    add("b");
    show("two");

    expect(names()).toEqual(["one", "two"]);
    expect(useTabsStore.getState().tabs[1]?.work).toBeNull();
    expect(useDocumentStore.getState().history.present.state.textdraws).toEqual([]);
  });

  it("should take a project that is shown again out of those that were closed", () => {
    useTabsStore.getState().shelve([{ id: "one", name: "one", work: null, index: 0, keptAt: 0 }, { id: "two", name: "two", work: null, index: 0, keptAt: 0 }]);
    show("one");

    expect(useTabsStore.getState().closed.map(tab => tab.id)).toEqual(["two"]);
  });

  it("should tell whoever reads several stores once, with all of the project there", () => {
    const seen: Array<string> = [];
    const listener = onceChanged(() => seen.push(`${useProjectStore.getState().id} ${useDocumentStore.getState().history.present.state.name}`));
    const stops = [useDocumentStore.subscribe(listener), useProjectStore.subscribe(listener)];

    show("one");
    stops.forEach(stop => stop());

    expect(seen).toEqual(["one one"]);
  });

  describe("an untouched project", () => {
    it.each<readonly [string, () => void]>([
      ["something was added", () => add("a")],
      ["something was added and undone", () => {
        add("a");
        useDocumentStore.getState().undo();
      }],
      ["its screen was changed", () => useViewStore.getState().setScreen({ width: 1280, height: 720 })],
      ["it has a file", () => useProjectStore.getState().attach(createProjectFile())],
      ["another window has it", () => useProjectStore.getState().leave(EAway.ELSEWHERE)],
      ["the browser keeps it", () => useProjectStore.getState().list([{ id: "one", name: "one", count: 0, updatedAt: 1 }])],
    ])("should be none anymore once %s", (_, touch) => {
      show("one");
      touch();

      expect(isUntouched()).toBe(false);
    });
  });

  describe("ending what is being done", () => {
    it("should take what is typed in a field as typed, for the project it was typed in", () => {
      const field = document.createElement("input");

      show("one");
      field.addEventListener("blur", () => add("typed"));
      document.body.append(field);
      field.focus();
      show("two");

      expect(useTabsStore.getState().tabs[0]?.work?.document.history.present.state.textdraws.map(textdraw => textdraw.id)).toEqual(["typed"]);
      expect(useDocumentStore.getState().history.present.state.textdraws).toEqual([]);
    });

    it("should leave the focus where it is when nothing is typed there", () => {
      const button = document.createElement("button");

      document.body.append(button);
      button.focus();
      endWork();

      expect(document.activeElement).toBe(button);
    });

    it("should end a drag with what it did, and put back what only shows", () => {
      const putBack = vi.fn(() => setOnlyShown(null));

      show("one");
      useDocumentStore.getState().beginGesture("Move");
      useDocumentStore.getState().updateGesture(document => addTextDraw(document, createTextDraw({ id: "a", name: "A" })));
      useToolStore.getState().hold(useDocumentStore.getState());
      setOnlyShown(putBack);
      endWork();

      expect(putBack).toHaveBeenCalledOnce();
      expect(hasOnlyShown()).toBe(false);
      expect(useDocumentStore.getState().history.gesture).toBeNull();
      expect(useDocumentStore.getState().history.past).toHaveLength(1);
      expect(useToolStore.getState().held).toBeNull();
    });
  });
});
