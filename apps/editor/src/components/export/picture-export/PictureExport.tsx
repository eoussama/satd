import type { JSX } from "react";

import type { ISelectOption } from "../../../core/types/props/select-property.props.type.ts";

import { joinParts, t } from "@satd/language";
import { ESeverity } from "@satd/model";
import { Copy, Download } from "lucide-react";
import { useId, useMemo } from "react";
import { copyFile } from "../../../core/clipboard/file.helper.ts";
import { PICTURE_SCALE_MAX } from "../../../core/consts/export.const.ts";
import { PNG_FILE } from "../../../core/consts/file.const.ts";
import { AREA_CHOICES, BACKDROP_HINTS, HUD_HINT, NO_BACKDROP_HINT, NO_HUD_HINT } from "../../../core/consts/shot.const.ts";
import { EBackground } from "../../../core/enums/background.enum.ts";
import { EReach } from "../../../core/enums/reach.enum.ts";
import { downloadFile, toFileName } from "../../../core/file/file.helper.ts";
import { formatBytes } from "../../../core/game/format.helper.ts";
import { isAnyHudShown } from "../../../core/hud/parts.helper.ts";
import { getShotScreen } from "../../../core/shot/shot.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { formatScreen } from "../../../core/view/screen.helper.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import { useShot } from "../../../hooks/shot.hook.ts";
import { useExportStore } from "../../../state/export.state.ts";
import { usePictureStore } from "../../../state/picture.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import IssueMark from "../../layers/issue-mark/IssueMark.tsx";
import SelectProperty from "../../properties/select-property/SelectProperty.tsx";
import { Button } from "../../ui/button.tsx";
import { DialogFooter } from "../../ui/dialog.tsx";
import OptionChoice from "../option-choice/OptionChoice.tsx";
import OptionRow from "../option-row/OptionRow.tsx";
import OptionSwitch from "../option-switch/OptionSwitch.tsx";



/**
 * @description
 * What stands for the target screen of the project among the sizes, where every other is how many times it is larger than the canvas
 */
const TARGET = 0;

/**
 * @description
 * What the dialog that exports a picture holds, once the editor knows files of the user's game: the options at the left,
 * and beside them the picture itself, painted again as they change. Under it is what a player would see otherwise,
 * and under them all are the ways it leaves: to the clipboard, or as a file named after the project.
 *
 * With something selected, the picture can be of what is selected alone. While something of the HUD shows over the canvas,
 * the picture can have that too. The size, the background and that are the project's, and are kept with it.
 *
 * @returns The rendered options, picture and buttons
 */
function PictureExport(): JSX.Element {
  const name = useSettledDocument(state => state.history.present.state.name);
  const selection = useSettledDocument(state => state.selection);
  const { scale, background, hud } = useExportStore(state => state.settings.picture);
  const hasHud = useSettingsStore(state => isAnyHudShown(state.settings.hud));
  const target = useViewStore(state => state.screen);
  const kind = useViewStore(state => state.background.kind);
  const hasPicture = usePictureStore(state => state.picture !== null);
  const area = useExportStore(state => state.area);
  const { setArea, setPicture } = useExportStore.getState();
  const [sizeId, notesId] = [useId(), useId()];
  const init = useMemo(() => ({ scale, background, hud: hud && hasHud, around: area === EReach.SELECTED && selection.length > 0 ? selection : null }), [scale, background, hud, hasHud, area, selection]);
  const { shot, url, failure, painting } = useShot(init);
  // A project that is laid over a picture shows black until it has one, or where this browser does not have it.
  const backdrop = kind === EBackground.PICTURE && !hasPicture ? EBackground.BLACK : kind;
  const file = toFileName(name, PNG_FILE);
  const isReady = shot !== null && !painting;
  const sizes: ReadonlyArray<ISelectOption<number>> = [
    { value: TARGET, label: `${formatScreen(target)}`, group: t("export.pictureExport.targetScreen") },
    ...Array.from({ length: PICTURE_SCALE_MAX }, (_, index) => ({ value: index + 1, label: formatScreen(getShotScreen(index + 1, target)), group: t("export.multiplesOfTheCanvas") })),
  ];

  return (
    <>
      <div className="flex min-h-0 flex-1 max-sm:flex-none max-sm:flex-col">
        <div className="flex w-76 shrink-0 flex-col overflow-y-auto border-e px-4 py-2 max-sm:w-full max-sm:border-e-0 max-sm:border-b">
          <OptionRow
            label={t("export.pictureExport.size")}
            hint={scale === null
              ? t("export.theTargetScreenOfTheProjectIn")
              : scale === 1 ? t("export.theCanvasAsItIs") : t("export.scaleTimesTheCanvas", { scale })}
            hintId={sizeId}
          >
            <div className="flex w-32">
              <SelectProperty title={t("export.pictureExport.size")} value={scale ?? TARGET} options={sizes} onChange={picked => setPicture({ scale: picked === TARGET ? null : picked })} />
            </div>
          </OptionRow>

          {selection.length > 0 && <OptionChoice label={t("export.pictureExport.area")} value={area} choices={AREA_CHOICES} onChange={setArea} />}

          <OptionSwitch label={t("export.pictureExport.background")} hint={background ? BACKDROP_HINTS[backdrop] : NO_BACKDROP_HINT} checked={background} onChange={next => setPicture({ background: next })} />

          {hasHud && <OptionSwitch label="HUD" hint={hud ? HUD_HINT : NO_HUD_HINT} checked={hud} onChange={next => setPicture({ hud: next })} />}
        </div>

        <div className="flex min-w-0 flex-1 flex-col max-sm:h-60 max-sm:flex-none">
          <div className="relative flex min-h-0 flex-1 items-center justify-center bg-stage p-4">
            {url !== null && (
              <img
                src={url}
                alt={t("export.thePictureAsItIsExported")}
                draggable={false}
                className={cn("block max-h-full max-w-full outline outline-border transition-opacity", !background && "bg-checker", painting && "opacity-40 delay-200")}
              />
            )}

            {failure !== null && !painting && <p role="alert" className="max-w-96 text-center text-xs text-pretty text-muted-foreground">{failure}</p>}

            {painting && <p role="status" className="absolute inset-x-0 bottom-0 p-3 text-center text-xs text-muted-foreground">{t("export.pictureExport.painting")}</p>}
          </div>

          {shot !== null && shot.notes.length > 0 && (
            <section aria-labelledby={notesId} className="flex max-h-28 shrink-0 flex-col gap-1 overflow-y-auto border-t px-3 py-2 text-xs">
              <h3 id={notesId} className="font-semibold">{t("export.leftOutOrNotExact")}</h3>

              <ul className="flex flex-col gap-1">
                {shot.notes.map(note => (
                  <li key={note} className="flex gap-2">
                    <IssueMark severity={ESeverity.WARNING} className="mt-px" />
                    <span className="text-pretty text-muted-foreground">{note}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>

      <DialogFooter className="items-center border-t px-4 py-3">
        <p className="me-auto min-w-0 sm:truncate text-xs text-muted-foreground tabular-nums">
          {isReady && joinParts([file, formatScreen(shot.size), formatBytes(shot.file.size)])}
        </p>

        <Button variant="outline" disabled={!isReady} focusableWhenDisabled onClick={() => shot !== null && downloadFile(PNG_FILE, file, shot.file)}>
          <Download className="size-3.5" />
          {t("export.pictureExport.download")}
        </Button>

        <Button data-first-focus disabled={!isReady} focusableWhenDisabled onClick={() => shot !== null && void copyFile(shot.file, t("export.copiedThePicture"))}>
          <Copy className="size-3.5" />
          {t("export.pictureExport.copy")}
        </Button>
      </DialogFooter>
    </>
  );
}

export default PictureExport;
