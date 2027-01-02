import type { JSX } from "react";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { TOAST_LIMIT } from "../../../core/consts/toast.const.ts";
import { toastManager } from "../../../core/toast/toast.helper.ts";
import { isMirrored } from "../../../core/utils/direction.ts";
import { useAnnouncements } from "../../../hooks/announcements.hook.ts";
import { useApp } from "../../../hooks/app.hook.ts";
import { useAtStart } from "../../../hooks/at-start.hook.ts";
import { useClipboard } from "../../../hooks/clipboard.hook.ts";
import { useFileDrop } from "../../../hooks/file-drop.hook.ts";
import { useIssues } from "../../../hooks/issues.hook.ts";
import { useKeptFocus } from "../../../hooks/kept-focus.hook.ts";
import { useLook } from "../../../hooks/look.hook.ts";
import { usePalettes } from "../../../hooks/palettes.hook.ts";
import { usePanelRoom } from "../../../hooks/panel-room.hook.ts";
import { usePrefabs } from "../../../hooks/prefabs.hook.ts";
import { usePreviews } from "../../../hooks/previews.hook.ts";
import { useProject } from "../../../hooks/project.hook.ts";
import { useShortcuts } from "../../../hooks/shortcuts.hook.ts";
import { useStart } from "../../../hooks/start.hook.ts";
import { useSupport } from "../../../hooks/support.hook.ts";
import { useText } from "../../../hooks/text.hook.ts";
import { useToasts } from "../../../hooks/toasts.hook.ts";
import { useTyping } from "../../../hooks/typing.hook.ts";
import { useWindows } from "../../../hooks/windows.hook.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import CommandMenu from "../../command-menu/command-menu/CommandMenu.tsx";
import PawnDialog from "../../export/pawn-dialog/PawnDialog.tsx";
import PictureDialog from "../../export/picture-dialog/PictureDialog.tsx";
import ImportDialog from "../../import/import-dialog/ImportDialog.tsx";
import LinkDialogs from "../../link/link-dialogs/LinkDialogs.tsx";
import CustomDialog from "../../models/custom-dialog/CustomDialog.tsx";
import PlayDialog from "../../play/play-dialog/PlayDialog.tsx";
import AwayNotice from "../../project/away-notice/AwayNotice.tsx";
import DropOverlay from "../../project/drop-overlay/DropOverlay.tsx";
import SettingsDialog from "../../settings/settings-dialog/SettingsDialog.tsx";
import SetupDialog from "../../setup/setup-dialog/SetupDialog.tsx";
import Tour from "../../setup/tour/Tour.tsx";
import ColorTool from "../../tools/color-tool/ColorTool.tsx";
import RepeatTool from "../../tools/repeat-tool/RepeatTool.tsx";
import ToolGhost from "../../tools/tool-ghost/ToolGhost.tsx";
import { ToastProvider } from "../../ui/toast.tsx";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import Announcer from "../announcer/Announcer.tsx";
import ProjectArea from "../project-area/ProjectArea.tsx";
import QuestionDialog from "../question-dialog/QuestionDialog.tsx";
import SidePanel from "../side-panel/SidePanel.tsx";
import StatusBar from "../status-bar/StatusBar.tsx";
import Toaster from "../toaster/Toaster.tsx";
import TopBar from "../top-bar/TopBar.tsx";



/**
 * @description
 * The editor's frame: the top bar, the toolbox, the stage with the tabs of the open projects over it, the side panel with the properties and the layers, and the status bar.
 * It fills the window, and is where it is given its look, dark or light, where key presses become commands and what is pasted is taken, where what is typed in a field comes in as what is meant by it,
 * where the document is validated and its model previews are rendered,
 * where the document and the text it is written as are kept one, where the project is kept in the browser as it changes,
 * and where a project file dropped on the window is opened.
 * Beside other windows of the editor it edits a project by itself, or leaves it to them: nothing but the tabs of the other projects is at hand then,
 * under what says that another window has it.
 * It is also where the panels are kept from leaving the stage no room, and where the editor is run as an app,
 * which the browser keeps to open with no network, and where the days it is used on are counted.
 * Over the frame stand what the editor shows over itself: the preview of the screen as a player sees it, the settings dialog, the custom models of the project,
 * the dialogs work goes out and comes in through, the one that asks on the first use how the editor is to start, the cards of the tour, the command menu,
 * the question it asks before doing something, the toasts that say what just happened, what says a file can be dropped while one is dragged,
 * what goes with the pointer while it carries a tool, and the magnifier of the color picker.
 * Out of sight stands what a screen reader is told of what changes on the canvas.
 *
 * @returns The rendered editor
 */
function App(): JSX.Element {
  useLook();
  useShortcuts();
  useClipboard();
  useTyping();
  useIssues();
  usePreviews();
  usePanelRoom();
  useText();
  useProject();
  useStart();
  useWindows();
  usePrefabs();
  usePalettes();
  useApp();
  useSupport();
  useToasts();
  useAnnouncements();
  useKeptFocus();

  const dragging = useFileDrop();
  const isAway = useProjectStore(state => state.away !== null);
  const isStart = useAtStart();

  return (
    <DirectionProvider direction={isMirrored() ? "rtl" : "ltr"}>
      <TooltipProvider delay={500}>
        <ToastProvider toastManager={toastManager} limit={TOAST_LIMIT}>
          <div className="relative isolate flex h-full flex-col">
            <div inert={isAway} className="contents">
              <TopBar />
            </div>

            <div className="relative flex min-h-0 flex-1">
              <ProjectArea />
              {!isStart && (
                <div inert={isAway} className="contents">
                  <SidePanel />
                </div>
              )}
            </div>

            <div inert={isAway} className="contents">
              <StatusBar />
            </div>

            <AwayNotice />
          </div>

          <PlayDialog />
          <SettingsDialog />
          <CustomDialog />
          <ImportDialog />
          <PawnDialog />
          <PictureDialog />
          <LinkDialogs />
          <SetupDialog />
          <Tour />
          <CommandMenu />
          <QuestionDialog />
          <Toaster />
          <Announcer />
          <DropOverlay dragging={dragging} />
          <ToolGhost />
          <ColorTool />
          <RepeatTool />
        </ToastProvider>
      </TooltipProvider>
    </DirectionProvider>
  );
}

export default App;
