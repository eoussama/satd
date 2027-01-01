import { afterEach, describe, expect, it } from "vitest";

import { useCursorStore } from "../../state/cursor.state.ts";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGuideStore } from "../../state/guide.state.ts";
import { useHoverStore } from "../../state/hover.state.ts";
import { useIssuesStore } from "../../state/issues.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useTypingStore } from "../../state/typing.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { exposeStores } from "./hook.helper.ts";



describe("the hook of the end-to-end tests", () => {
  afterEach(() => {
    delete window.__SATD__;
  });

  it("should not be there until it is asked for", () => {
    expect(window.__SATD__).toBeUndefined();
  });

  it("should hand over the very stores the editor runs on", async () => {
    exposeStores();

    expect(window.__SATD__?.document).toBe(useDocumentStore);
    expect(window.__SATD__?.view).toBe(useViewStore);
    expect(window.__SATD__?.cursor).toBe(useCursorStore);
    expect(window.__SATD__?.settings).toBe(useSettingsStore);
    expect(window.__SATD__?.hover).toBe(useHoverStore);
    expect(window.__SATD__?.guide).toBe(useGuideStore);
    expect(window.__SATD__?.readGuides()).toEqual([]);
    expect(window.__SATD__?.issues).toBe(useIssuesStore);
    expect(window.__SATD__?.layers).toBe(useLayersStore);
    expect(window.__SATD__?.palette).toBe(usePaletteStore);
    expect(await window.__SATD__?.changePalette("gone", () => null)).toBe(false);
    expect(window.__SATD__?.project).toBe(useProjectStore);
    expect(window.__SATD__?.dialog).toBe(useDialogStore);
    expect(window.__SATD__?.typing).toBe(useTypingStore);
  });
});
