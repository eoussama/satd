import { describe, expect, it, vi } from "vitest";

import { EPanel } from "../core/enums/panel.enum.ts";
import { EStageTool } from "../core/enums/stage-tool.enum.ts";
import { ETextDrawKind } from "../core/enums/textdraw-kind.enum.ts";
import { useAppStore } from "./app.state.ts";
import { useCursorStore } from "./cursor.state.ts";
import { useDialogStore } from "./dialog.state.ts";
import { useDocumentStore } from "./document.state.ts";
import { useHelpStore } from "./help.state.ts";
import { useSettingsStore } from "./settings.state.ts";
import { followDrag, subscribeToStores } from "./stores.helper.ts";
import { useToolStore } from "./tool.state.ts";
import { useViewStore } from "./view.state.ts";



describe("the stores", () => {
  it("should tell a listener of a change of the document store", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToStores(listener);

    useDocumentStore.getState().change("Rename project", document => ({ ...document, name: "Speedometer" }));
    unsubscribe();

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("should tell a listener of a change of the settings store", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToStores(listener);

    useSettingsStore.getState().togglePanel(EPanel.SIDE);
    unsubscribe();

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("should tell a listener of a change of the view store", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToStores(listener);

    useViewStore.getState().panBy({ x: 10, y: 0 });
    unsubscribe();

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("should tell a listener of a change of what shows over the editor", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToStores(listener);

    useDialogStore.getState().openSettings();
    unsubscribe();

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("should tell a listener that the help opens, which its button goes by", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToStores(listener);

    useHelpStore.getState().open();
    unsubscribe();

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("should tell a listener of a change of what the browser offers of the editor as an app", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToStores(listener);

    useAppStore.getState().offer(true);
    unsubscribe();

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("should tell a listener nothing of the pointer, which moves all the time and decides nothing", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToStores(listener);

    useCursorStore.getState().move({ x: 10, y: 10 });
    unsubscribe();

    expect(listener).not.toHaveBeenCalled();
  });

  it("should tell a listener nothing of a drag on the canvas until it ends", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToStores(listener);

    useToolStore.getState().hold(useDocumentStore.getState());
    useDocumentStore.getState().change("Rename project", document => ({ ...document, name: "Speedometer" }));

    expect(listener).not.toHaveBeenCalled();

    useToolStore.getState().hold(null);

    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
  });

  it("should tell a listener nothing once it has stopped listening", () => {
    const listener = vi.fn();

    subscribeToStores(listener)();
    useDocumentStore.getState().change("Rename project", document => ({ ...document, name: "Speedometer" }));
    useSettingsStore.getState().togglePanel(EPanel.SIDE);
    useViewStore.getState().panBy({ x: 10, y: 0 });

    expect(listener).not.toHaveBeenCalled();
  });

  it("should tell what follows a drag of every move of it, of how it leaves the document, and of nothing else", () => {
    const names: Array<string> = [];
    const unsubscribe = followDrag(state => names.push(state.history.present.state.name));
    const rename = (name: string): void => useDocumentStore.getState().change("Rename project", document => ({ ...document, name }));

    rename("Before");
    useToolStore.getState().hold(useDocumentStore.getState());
    rename("First");
    rename("Second");
    useDocumentStore.getState().undo();
    useToolStore.getState().hold(null);
    rename("After");

    expect(names).toEqual(["First", "Second", "First", "First"]);

    unsubscribe();
    useToolStore.getState().hold(useDocumentStore.getState());
    rename("Unheard");

    expect(names).toHaveLength(4);
  });

  it("should tell a listener of a tool that is taken up to draw, and of nothing else the pointer does", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToStores(listener);

    useToolStore.getState().take(ETextDrawKind.BOX);
    useToolStore.getState().point("crosshair", null);
    unsubscribe();

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("should tell what follows a drag nothing of one that draws, which is of no TextDraw that shows around the canvas", () => {
    const follow = vi.fn();
    const unsubscribe = followDrag(follow);

    useToolStore.getState().take(ETextDrawKind.BOX);
    useToolStore.getState().hold(useDocumentStore.getState());
    useDocumentStore.getState().beginGesture("Add box");
    useDocumentStore.getState().updateGesture(document => ({ ...document, name: "Drawn" }));
    useDocumentStore.getState().commitGesture();
    useToolStore.getState().hold(null);

    expect(follow).not.toHaveBeenCalled();

    // Any other tool that is taken up has nothing to do with what is dragged.
    useToolStore.getState().take(EStageTool.ZOOM);
    useToolStore.getState().hold(useDocumentStore.getState());
    useDocumentStore.getState().change("Move", document => ({ ...document, name: "Moved" }));
    useToolStore.getState().hold(null);
    unsubscribe();

    expect(follow).toHaveBeenCalledTimes(2);
  });
});
