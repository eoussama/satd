import type { LucideIcon } from "lucide-react";
import type { JSX } from "react";

import type { TSettingsSection } from "../../../core/enums/settings-section.enum.ts";

import { Download, Gamepad2, Info, Keyboard, MousePointer2, RotateCcw, SlidersHorizontal, Upload } from "lucide-react";
import { SETTINGS_SECTIONS } from "../../../core/consts/settings-section.const.ts";
import { ESettingsSection } from "../../../core/enums/settings-section.enum.ts";
import { exportSettings, importSettings, resetSettings } from "../../../core/settings/file.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { Button } from "../../ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../../ui/dialog.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../ui/tabs.tsx";
import AboutSettings from "../about-settings/AboutSettings.tsx";
import CanvasSettings from "../canvas-settings/CanvasSettings.tsx";
import EditorSettings from "../editor-settings/EditorSettings.tsx";
import GameSettings from "../game-settings/GameSettings.tsx";
import ShortcutsSettings from "../shortcuts-settings/ShortcutsSettings.tsx";



/**
 * @description
 * What each section of the dialog is marked with in its list, and what it shows
 */
const SECTIONS: Readonly<Record<TSettingsSection, readonly [icon: LucideIcon, body: () => JSX.Element]>> = {
  [ESettingsSection.SHORTCUTS]: [Keyboard, ShortcutsSettings],
  [ESettingsSection.CANVAS]: [MousePointer2, CanvasSettings],
  [ESettingsSection.EDITOR]: [SlidersHorizontal, EditorSettings],
  [ESettingsSection.GAME]: [Gamepad2, GameSettings],
  [ESettingsSection.ABOUT]: [Info, AboutSettings],
};

/**
 * @description
 * What the file of the settings is done with, under the list of sections: what each button says, its mark and what it does
 */
const ACTIONS: ReadonlyArray<readonly [label: string, icon: LucideIcon, run: () => Promise<void>]> = [
  ["Import settings", Upload, importSettings],
  ["Export settings", Download, exportSettings],
  ["Reset settings", RotateCcw, resetSettings],
];

/**
 * @description
 * The settings dialog, over the editor: the list of its sections at the left, and the section that is picked beside it,
 * under its name and what it holds. It opens on the section it showed last. Under the list are the buttons that take
 * the settings from a file, save them to one and put them all back to their defaults.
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
      <DialogContent className="flex h-[36rem] max-h-[calc(100%-2rem)] gap-0 overflow-hidden p-0 sm:max-w-[46rem]">
        <Tabs orientation="vertical" value={section} className="min-w-0 flex-1 flex-row" onValueChange={(value: TSettingsSection) => showSection(value)}>
          <div className="flex w-44 shrink-0 flex-col gap-2 border-r bg-panel p-2">
            <DialogTitle className="flex h-7 items-center px-2">Settings</DialogTitle>
            <DialogDescription className="sr-only">Every change is in force at once, and kept in this browser.</DialogDescription>

            <TabsList className="flex-col items-stretch gap-0.5">
              {SETTINGS_SECTIONS.map(([id, title]) => {
                const [Icon] = SECTIONS[id];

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
                This browser does not keep the settings. They last until this window is closed: export them to have them again.
              </p>
            )}

            <div className={cn("flex flex-col gap-0.5 border-t pt-2", isKept && "mt-auto")}>
              {ACTIONS.map(([label, Icon, run]) => (
                <Button key={label} variant="ghost" className="justify-start gap-2 px-2" onClick={() => void run()}>
                  <Icon className="size-3.5" />
                  {label}
                </Button>
              ))}
            </div>
          </div>

          {SETTINGS_SECTIONS.map(([id, title, hint]) => {
            const [, Body] = SECTIONS[id];

            return (
              <TabsContent key={id} value={id} className="flex min-w-0 flex-col">
                <div className="flex h-12 shrink-0 flex-col justify-center border-b pr-12 pl-4">
                  <h2 className="font-semibold">{title}</h2>
                  <p className="truncate text-xs text-muted-foreground">{hint}</p>
                </div>

                <Body />
              </TabsContent>
            );
          })}
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

export default SettingsDialog;
