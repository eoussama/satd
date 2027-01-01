import type { LucideIcon } from "lucide-react";
import type { JSX } from "react";

import type { TSettingsSection } from "../../../core/enums/settings-section.enum.ts";

import { t } from "@satd/language";
import { Download, Gamepad2, Info, Keyboard, MousePointer2, RotateCcw, SlidersHorizontal, Upload } from "lucide-react";
import { findLastFocus } from "../../../core/command-menu/field.helper.ts";
import { SETTINGS_PART } from "../../../core/consts/part.const.ts";
import { SETTINGS_SECTIONS } from "../../../core/consts/settings-section.const.ts";
import { ESettingsSection } from "../../../core/enums/settings-section.enum.ts";
import { exportSettings, importSettings, resetSettings } from "../../../core/settings/file.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import LoadedPart from "../../generic/loaded-part/LoadedPart.tsx";
import { Button } from "../../ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../../ui/dialog.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../ui/tabs.tsx";



/**
 * @description
 * What each section of the dialog is marked with in its list
 */
const ICONS: Readonly<Record<TSettingsSection, LucideIcon>> = {
  [ESettingsSection.SHORTCUTS]: Keyboard,
  [ESettingsSection.CANVAS]: MousePointer2,
  [ESettingsSection.EDITOR]: SlidersHorizontal,
  [ESettingsSection.GAME]: Gamepad2,
  [ESettingsSection.ABOUT]: Info,
};

/**
 * @description
 * What the file of the settings is done with, under the list of sections: what each button says, its mark and what it does
 */
const ACTIONS: ReadonlyArray<readonly [label: string, icon: LucideIcon, run: () => Promise<void>]> = [
  [t("settings.settingsDialog.importSettings"), Upload, importSettings],
  [t("settings.settingsDialog.exportSettings"), Download, exportSettings],
  [t("settings.settingsDialog.resetSettings"), RotateCcw, resetSettings],
];

/**
 * @description
 * The settings dialog, over the editor: the list of its sections at the left, and the section that is picked beside it,
 * under its name and what it holds. It opens on the section it showed last. Under the list are the buttons that take
 * the settings from a file, save them to one and put them all back to their defaults.
 * What the sections show is loaded once the dialog is first opened, and the dialog itself with the editor, so that it always opens at once.
 * Nothing is confirmed on the way out: every change is in force and kept as it is made.
 * A browser that does not keep the settings is said so, over the button that puts them in a file.
 * Escape, the button at its corner and a click outside it close it.
 *
 * @returns The rendered dialog, or nothing while it is closed
 */
function SettingsDialog(): JSX.Element {
  const open = useDialogStore(state => state.settings);
  const section = useDialogStore(state => state.section);
  const isKept = useSettingsStore(state => state.isKept);
  const { openSettings, closeSettings, showSection } = useDialogStore.getState();

  return (
    <Dialog open={open} onOpenChange={next => next ? openSettings() : closeSettings()}>
      <DialogContent finalFocus={findLastFocus} className="flex h-[36rem] gap-0 dialog-parts p-0 sm:max-w-[min(46rem,calc(100%-2rem))]">
        <Tabs orientation="vertical" value={section} className="min-w-0 flex-1 flex-row max-sm:flex-col" onValueChange={(value: TSettingsSection) => showSection(value)}>
          <div className="flex min-w-44 shrink-0 flex-col gap-2 border-e bg-panel p-2 max-sm:w-full max-sm:border-e-0 max-sm:border-b">
            <DialogTitle className="flex h-7 items-center px-2">{t("settings.settingsDialog.settings")}</DialogTitle>
            <DialogDescription className="sr-only">{t("settings.everyChangeIsInForceAtOnce")}</DialogDescription>

            <TabsList aria-label={t("settings.settingsDialog.sections")} className="flex-col items-stretch gap-0.5 max-sm:flex-row max-sm:flex-wrap">
              {SETTINGS_SECTIONS.map(([id, title]) => {
                const Icon = ICONS[id];

                return (
                  <TabsTrigger key={id} value={id} className="h-7 justify-start gap-2 text-sm font-medium">
                    <Icon />
                    {title}
                  </TabsTrigger>
                );
              })}
            </TabsList>

            {!isKept && (
              <p role="alert" data-slot="settings-unkept" className="mt-auto px-2 pb-2 text-xs text-pretty text-warning">
                {t("settings.thisBrowserDoesNotKeepTheSettings")}
              </p>
            )}

            <div className={cn("flex flex-col gap-0.5 border-t pt-2 max-sm:flex-row max-sm:flex-wrap", isKept && "mt-auto")}>
              {ACTIONS.map(([label, Icon, run]) => (
                <Button key={label} variant="ghost" className="justify-start gap-2 px-2" onClick={() => void run()}>
                  <Icon className="size-3.5" />
                  {label}
                </Button>
              ))}
            </div>
          </div>

          {SETTINGS_SECTIONS.map(([id, title, hint]) => (
            <TabsContent key={id} value={id} className="flex min-w-0 flex-col">
              <div className="flex min-h-12 shrink-0 flex-col justify-center border-b py-1 pe-12 ps-4">
                <h2 className="font-semibold">{title}</h2>
                <p className="text-xs text-muted-foreground">{hint}</p>
              </div>

              <LoadedPart part={SETTINGS_PART} what={t("settings.settingsDialog.theSettings")} props={{ section: id }} />
            </TabsContent>
          ))}
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

export default SettingsDialog;
