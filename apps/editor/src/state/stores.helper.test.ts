import { describe, expect, it, vi } from "vitest";

import { EPanel } from "../core/enums/panel.enum.ts";
import { useAppStore } from "./app.state.ts";
import { useCursorStore } from "./cursor.state.ts";
import { useDialogStore } from "./dialog.state.ts";
import { useDocumentStore } from "./document.state.ts";
import { useSettingsStore } from "./settings.state.ts";
import { followDrag, subscribeToStores } from "./stores.helper.ts";
import { useToolStore } from "./tool.state.ts";
import { useViewStore } from "./view.state.ts";



describe("the stores", () => {
  it("should tell a listener of a change of the document store", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToStores(listener);

    useDocumentStore.getState().change("Rename document", document => ({ ...document, name: "Speedometer" }));
    unsubscribe();

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("should tell a listener of a change of the settings store", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToStores(listener);

    useSettingsStore.getState().togglePanel(EPanel.LAYERS);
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
    useDocumentStore.getState().change("Rename document", document => ({ ...document, name: "Speedometer" }));

    expect(listener).not.toHaveBeenCalled();

    useToolStore.getState().hold(null);

    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
  });

  it("should tell a listener nothing once it has stopped listening", () => {
    const listener = vi.fn();

    subscribeToStores(listener)();
    useDocumentStore.getState().change("Rename document", document => ({ ...document, name: "Speedometer" }));
    useSettingsStore.getState().togglePanel(EPanel.LAYERS);
    useViewStore.getState().panBy({ x: 10, y: 0 });

    expect(listener).not.toHaveBeenCalled();
  });

  it("should tell what follows a drag of every move of it, of how it leaves the document, and of nothing else", () => {
    const names: Array<string> = [];
    const unsubscribe = followDrag(state => names.push(state.history.present.state.name));
    const rename = (name: string): void => useDocumentStore.getState().change("Rename document", document => ({ ...document, name }));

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
});
