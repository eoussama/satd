import { afterEach, describe, expect, it } from "vitest";

import { useCursorStore } from "../../state/cursor.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { exposeStores } from "./hook.helper.ts";



describe("the hook of the end-to-end tests", () => {
  afterEach(() => {
    delete window.__SATD__;
  });

  it("should not be there until it is asked for", () => {
    expect(window.__SATD__).toBeUndefined();
  });

  it("should hand over the very stores the editor runs on", () => {
    exposeStores();

    expect(window.__SATD__?.document).toBe(useDocumentStore);
    expect(window.__SATD__?.view).toBe(useViewStore);
    expect(window.__SATD__?.cursor).toBe(useCursorStore);
    expect(window.__SATD__?.settings).toBe(useSettingsStore);
  });
});
