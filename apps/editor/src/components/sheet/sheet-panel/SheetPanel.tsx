import type { JSX } from "react";

import type { TSheetTab } from "../../../core/enums/sheet-tab.enum.ts";

import { t } from "@satd/language";
import { Copy, Download, MessageSquareText, X } from "lucide-react";
import { useEffect, useId } from "react";
import { readyCopies } from "../../../core/clipboard/ready.helper.ts";
import { PANELS } from "../../../core/consts/panel.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { EPanel } from "../../../core/enums/panel.enum.ts";
import { ESheetTab } from "../../../core/enums/sheet-tab.enum.ts";
import { ESide } from "../../../core/enums/side.enum.ts";
import { getPanelCommand } from "../../../core/panel/panel.helper.ts";
import { showSheet } from "../../../core/panel/sheet.helper.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import PawnSettingsButton from "../../export/pawn-settings-button/PawnSettingsButton.tsx";
import CommandButton from "../../generic/command-button/CommandButton.tsx";
import PanelPart from "../../layout/panel-part/PanelPart.tsx";
import PanelResizer from "../../layout/panel-resizer/PanelResizer.tsx";
import Panel from "../../layout/panel/Panel.tsx";
import { Tabs, TabsList, TabsTrigger } from "../../ui/tabs.tsx";
import SheetTabs from "../sheet-tabs/SheetTabs.tsx";



/**
 * @description
 * The panel between the stage and the side panel that shows the document as text, with two tabs in its header:
 * the text, in which the document can be edited, and the Pawn code it is exported as, which follows it.
 * The tab shown is the one the settings say, so that a command can show the one it is of, and the panel opens on the one it was left on.
 * What the header offers is of the tab: both are copied and saved as a file there, the code has its options,
 * and the text the guide that tells an AI chat how to write one. At its end is what closes the panel.
 *
 * @returns The rendered panel, or nothing while it is collapsed
 */
function SheetPanel(): JSX.Element {
  const tab = useSettingsStore(state => state.settings.editor.sheetTab);
  const closes = useSettingsStore(state => getPanelCommand(state.settings, EPanel.SHEET));
  const id = useId();
  const [copies, saves] = tab === ESheetTab.PAWN ? [ECommand.COPY_AS_PAWN, ECommand.DOWNLOAD_AS_PAWN] : [ECommand.COPY_AS_TEXT, ECommand.SAVE_AS_TEXT];

  // What its header offers to copy is there by the time it is clicked.
  useEffect(readyCopies, []);

  return (
    <Panel panel={EPanel.SHEET}>
      <PanelPart
        title={PANELS[EPanel.SHEET].title}
        area={EPanel.SHEET}
        edge={<PanelResizer panel={EPanel.SHEET} />}
        header={(
          <Tabs value={tab} onValueChange={(value: TSheetTab) => showSheet(value)}>
            <TabsList aria-label={t("sheet.textAndPawnCode")}>
              <TabsTrigger id={`${id}-text`} aria-controls={tab === ESheetTab.TEXT ? `${id}-text-panel` : undefined} value={ESheetTab.TEXT}>{t("sheet.sheetPanel.text")}</TabsTrigger>
              <TabsTrigger id={`${id}-pawn`} aria-controls={tab === ESheetTab.PAWN ? `${id}-pawn-panel` : undefined} value={ESheetTab.PAWN}>{t("sheet.sheetPanel.pawn")}</TabsTrigger>
            </TabsList>
          </Tabs>
        )}
        actions={(
          <>
            {tab === ESheetTab.PAWN && <PawnSettingsButton />}

            {tab === ESheetTab.TEXT && (
              <CommandButton command={ECommand.COPY_GUIDE} small align={ESide.RIGHT}>
                <MessageSquareText />
              </CommandButton>
            )}

            <CommandButton key={copies} command={copies} small align={ESide.RIGHT}>
              <Copy />
            </CommandButton>

            <CommandButton key={saves} command={saves} small align={ESide.RIGHT}>
              <Download />
            </CommandButton>

            <CommandButton command={closes} small toggles={false} align={ESide.RIGHT}>
              <X />
            </CommandButton>
          </>
        )}
      >
        <SheetTabs tab={tab} id={id} />
      </PanelPart>
    </Panel>
  );
}

export default SheetPanel;
