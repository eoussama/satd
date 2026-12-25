import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

import { DEFAULT_SETTINGS } from "../core/consts/settings.const.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { useSettingsStore } from "../state/settings.state.ts";



// Each test starts from an editor nobody has touched: nothing rendered, nothing kept in the browser,
// an empty document with nothing to undo, and the default settings.
afterEach(() => {
  cleanup();
  localStorage.clear();
  useDocumentStore.setState(useDocumentStore.getInitialState(), true);
  useSettingsStore.setState({ settings: DEFAULT_SETTINGS });
});
