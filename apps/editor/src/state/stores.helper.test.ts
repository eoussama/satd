import { describe, expect, it, vi } from "vitest";

import { EPanel } from "../core/enums/panel.enum.ts";
import { useDocumentStore } from "./document.state.ts";
import { useSettingsStore } from "./settings.state.ts";
import { subscribeToStores } from "./stores.helper.ts";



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

  it("should tell a listener nothing once it has stopped listening", () => {
    const listener = vi.fn();

    subscribeToStores(listener)();
    useDocumentStore.getState().change("Rename document", document => ({ ...document, name: "Speedometer" }));
    useSettingsStore.getState().togglePanel(EPanel.LAYERS);

    expect(listener).not.toHaveBeenCalled();
  });
});
