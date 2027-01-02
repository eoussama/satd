import { findCatalogModel } from "@satd/catalog";

import { cleanup, configure } from "@testing-library/react";
import { afterEach, beforeEach } from "vitest";
import { DEFAULT_SETTINGS } from "../core/consts/settings.const.ts";

import { useAnnounceStore } from "../state/announce.state.ts";
import { useAppStore } from "../state/app.state.ts";
import { useCursorStore } from "../state/cursor.state.ts";
import { useCustomStore } from "../state/custom.state.ts";
import { useDialogStore } from "../state/dialog.state.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { useExportStore } from "../state/export.state.ts";
import { useGameStore } from "../state/game.state.ts";
import { useGuideStore } from "../state/guide.state.ts";
import { useHalvesStore } from "../state/halves.state.ts";
import { useHoverStore } from "../state/hover.state.ts";
import { useHelpStore } from "../state/help.state.ts";
import { useHudStore } from "../state/hud.state.ts";
import { useImportStore } from "../state/import.state.ts";
import { useIssuesStore } from "../state/issues.state.ts";
import { useLayersStore } from "../state/layers.state.ts";
import { useLookStore } from "../state/look.state.ts";
import { useMenuStore } from "../state/menu.state.ts";
import { useModelStore } from "../state/model.state.ts";
import { useNoticeStore } from "../state/notice.state.ts";
import { usePaletteStore } from "../state/palette.state.ts";
import { usePictureStore } from "../state/picture.state.ts";
import { usePlayStore } from "../state/play.state.ts";
import { usePrefabStore } from "../state/prefab.state.ts";
import { usePreviewStore } from "../state/preview.state.ts";
import { useProjectStore } from "../state/project.state.ts";
import { usePropertiesStore } from "../state/properties.state.ts";
import { useRepeatStore } from "../state/repeat.state.ts";
import { useSampleStore } from "../state/sample.state.ts";
import { useScriptStore } from "../state/script.state.ts";
import { useSettingsStore } from "../state/settings.state.ts";
import { useSheetStore } from "../state/sheet.state.ts";
import { useTabsStore } from "../state/tabs.state.ts";
import { useToolStore } from "../state/tool.state.ts";
import { useTypingStore } from "../state/typing.state.ts";
import { useViewStore } from "../state/view.state.ts";

import { useWordsStore } from "../state/words.state.ts";


import { giveWebgl, installRecordingContexts } from "./context.ts";



// The test environment draws nothing: a canvas is given a context that remembers what it was asked to draw.
installRecordingContexts();

// There is no server behind a test either: what a test does not give itself cannot be had, as without a network, and nothing goes out to look for it.
globalThis.fetch = async () => Promise.reject(new TypeError("Failed to fetch"));

// What is loaded once it is opened, such as the editor of the text, is waited for as long as a slow machine takes, within the time of a test.
// The one second that is waited otherwise is not enough for a machine that is busy with other tests.
configure({ asyncUtilTimeout: 15_000 });

// The catalog of the models is there, as it is from a moment after the editor shows.
beforeEach(() => useModelStore.getState().know(findCatalogModel));

// Each test starts from an editor nobody has touched: nothing rendered, nothing kept in the browser, nothing known of the editor as an app,
// an empty document with nothing to undo, the default settings, the dark look, a view nobody has moved, the pointer off the stage, over no TextDraw and dragging nothing, nothing typed on the canvas, no words selected in a text, no color taken for anything,
// nothing of the HUD painted, no guide selected,
// nothing told to a screen reader, the side panel not measured yet, the layers on their list, nothing asked of the properties panel, no issue found, the settings dialog closed, nothing asked,
// nothing used from the command menu, the preview as it first opens,
// a project the browser keeps nothing of on the only tab there is, exported as every new one is and written as no text and no code yet, no code to import, nothing known of the user's game and of no model preview,
// no notice sent away, no picture behind the TextDraws, no custom model, no prefab, no palette, and a browser without WebGL2.
afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  giveWebgl(null);
  useDocumentStore.setState(useDocumentStore.getInitialState(), true);
  useSettingsStore.setState({ settings: DEFAULT_SETTINGS, isKept: true, displaced: false });
  useLookStore.setState(useLookStore.getInitialState(), true);
  useViewStore.setState(useViewStore.getInitialState(), true);
  useCursorStore.setState(useCursorStore.getInitialState(), true);
  useHoverStore.setState(useHoverStore.getInitialState(), true);
  useHalvesStore.setState(useHalvesStore.getInitialState(), true);
  useHelpStore.setState(useHelpStore.getInitialState(), true);
  useHudStore.setState(useHudStore.getInitialState(), true);
  useGuideStore.setState(useGuideStore.getInitialState(), true);
  useAnnounceStore.setState(useAnnounceStore.getInitialState(), true);
  useAppStore.setState(useAppStore.getInitialState(), true);
  useToolStore.setState(useToolStore.getInitialState(), true);
  useTypingStore.setState(useTypingStore.getInitialState(), true);
  useWordsStore.setState(useWordsStore.getInitialState(), true);
  useSampleStore.setState(useSampleStore.getInitialState(), true);
  useRepeatStore.setState(useRepeatStore.getInitialState(), true);
  useLayersStore.setState(useLayersStore.getInitialState(), true);
  usePropertiesStore.setState(usePropertiesStore.getInitialState(), true);
  useIssuesStore.setState(useIssuesStore.getInitialState(), true);
  useDialogStore.setState(useDialogStore.getInitialState(), true);
  useMenuStore.setState({ used: [], sprites: [] });
  usePlayStore.setState(usePlayStore.getInitialState(), true);
  useProjectStore.setState(useProjectStore.getInitialState(), true);
  useTabsStore.setState(useTabsStore.getInitialState(), true);
  useExportStore.setState(useExportStore.getInitialState(), true);
  useImportStore.setState(useImportStore.getInitialState(), true);
  useScriptStore.setState(useScriptStore.getInitialState(), true);
  useSheetStore.setState(useSheetStore.getInitialState(), true);
  useGameStore.setState(useGameStore.getInitialState(), true);
  useNoticeStore.setState({ dismissed: new Set() });
  usePaletteStore.setState(usePaletteStore.getInitialState(), true);
  usePictureStore.setState(usePictureStore.getInitialState(), true);
  useCustomStore.setState(useCustomStore.getInitialState(), true);
  useModelStore.setState(useModelStore.getInitialState(), true);
  usePreviewStore.setState(usePreviewStore.getInitialState(), true);
  usePrefabStore.setState(usePrefabStore.getInitialState(), true);
});
