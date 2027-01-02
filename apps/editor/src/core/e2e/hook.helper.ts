import { useCursorStore } from "../../state/cursor.state.ts";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useGuideStore } from "../../state/guide.state.ts";
import { useHelpStore } from "../../state/help.state.ts";
import { useHoverStore } from "../../state/hover.state.ts";
import { useIssuesStore } from "../../state/issues.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { usePrefabStore } from "../../state/prefab.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useScriptStore } from "../../state/script.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { useTypingStore } from "../../state/typing.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { PALETTES_PART } from "../consts/part.const.ts";
import { readGuideList } from "../guide/change.helper.ts";



/**
 * @description
 * Hand the stores of the editor to the end-to-end tests, as `window.__SATD__`.
 *
 * It is called only in the build made for those tests, which main.tsx tells by its mode.
 * The mode is written into the bundle when it is built, so in any other build the call can never run
 * and the bundler leaves it out, with this file: the editor people use holds no way in.
 */
export function exposeStores(): void {
  window.__SATD__ = {
    document: useDocumentStore,
    view: useViewStore,
    cursor: useCursorStore,
    hover: useHoverStore,
    guide: useGuideStore,
    readGuides: readGuideList,
    issues: useIssuesStore,
    layers: useLayersStore,
    settings: useSettingsStore,
    sheet: useSheetStore,
    script: useScriptStore,
    project: useProjectStore,
    palette: usePaletteStore,
    changePalette: async (id, make) => (await PALETTES_PART.load())[1]?.changePalette(id, make) ?? false,
    prefab: usePrefabStore,
    tabs: useTabsStore,
    dialog: useDialogStore,
    help: useHelpStore,
    typing: useTypingStore,
    game: useGameStore,
  };
}
