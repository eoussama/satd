import type { JSX } from "react";

import type { IChoice } from "../../../core/types/choice.type.ts";
import type { ISelectOption } from "../../../core/types/props/select-property.props.type.ts";

import { ESeverity } from "@satd/model";
import { Copy, Download } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { copyFile } from "../../../core/clipboard/file.helper.ts";
import { PICTURE_SCALE_MAX } from "../../../core/consts/export.const.ts";
import { PNG_FILE } from "../../../core/consts/file.const.ts";
import { BACKDROP_HINTS, NO_BACKDROP_HINT } from "../../../core/consts/shot.const.ts";
import { EBackground } from "../../../core/enums/background.enum.ts";
import { downloadFile, toFileName } from "../../../core/file/file.helper.ts";
import { formatBytes } from "../../../core/game/format.helper.ts";
import { getShotScreen } from "../../../core/shot/shot.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { formatScreen } from "../../../core/view/screen.helper.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import { useShot } from "../../../hooks/shot.hook.ts";
import { useExportStore } from "../../../state/export.state.ts";
import { usePictureStore } from "../../../state/picture.state.ts";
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
 * What of the screen the picture is of: all of it, or what the selected TextDraws take of it
 */
type TArea = "screen" | "selection";

/**
 * @description
 * What the picture can be of
 */
const AREAS: ReadonlyArray<IChoice<TArea>> = [
  { value: "screen", label: "Screen", hint: "All of the game's screen." },
  { value: "selection", label: "Selection", hint: "What the selected TextDraws take of the screen, with whatever else is there." },
];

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
 * With something selected, the picture can be of what is selected alone. The size and the background are the project's,
 * and are kept with it.
 *
 * @returns The rendered options, picture and buttons
 */
function PictureExport(): JSX.Element {
  const name = useSettledDocument(state => state.history.present.state.name);
  const selection = useSettledDocument(state => state.selection);
  const { scale, background } = useExportStore(state => state.settings.picture);
  const target = useViewStore(state => state.screen);
  const kind = useViewStore(state => state.background.kind);
  const hasPicture = usePictureStore(state => state.picture !== null);
  const { setPicture } = useExportStore.getState();
  const [area, setArea] = useState<TArea>("screen");
  const [sizeId, notesId] = [useId(), useId()];
  const init = useMemo(() => ({ scale, background, around: area === "selection" && selection.length > 0 ? selection : null }), [scale, background, area, selection]);
  const { shot, url, failure, painting } = useShot(init);
  // A project that is laid over a picture shows black until it has one, or where this browser does not have it.
  const backdrop = kind === EBackground.PICTURE && !hasPicture ? EBackground.BLACK : kind;
  const file = toFileName(name, PNG_FILE);
  const isReady = shot !== null && !painting;
  const sizes: ReadonlyArray<ISelectOption<number>> = [
    { value: TARGET, label: `${formatScreen(target)}`, group: "Target screen" },
    ...Array.from({ length: PICTURE_SCALE_MAX }, (_, index) => ({ value: index + 1, label: formatScreen(getShotScreen(index + 1, target)), group: "Multiples of the canvas" })),
  ];

  return (
    <>
      <div className="flex min-h-0 flex-1 max-sm:flex-none max-sm:flex-col">
        <div className="flex w-76 shrink-0 flex-col overflow-y-auto border-r px-4 py-2 max-sm:w-full max-sm:border-r-0 max-sm:border-b">
          <OptionRow
            label="Size"
            hint={scale === null
              ? "The target screen of the project, in pixels."
              : `${scale === 1 ? "The canvas as it is" : `${scale} times the canvas`}. The game lays a screen of that size out anew, and nothing is scaled.`}
            hintId={sizeId}
          >
            <div className="flex w-32">
              <SelectProperty title="Size" value={scale ?? TARGET} options={sizes} onChange={picked => setPicture({ scale: picked === TARGET ? null : picked })} />
            </div>
          </OptionRow>

          {selection.length > 0 && <OptionChoice label="Area" value={area} choices={AREAS} onChange={setArea} />}

          <OptionSwitch label="Background" hint={background ? BACKDROP_HINTS[backdrop] : NO_BACKDROP_HINT} checked={background} onChange={next => setPicture({ background: next })} />
        </div>

        <div className="flex min-w-0 flex-1 flex-col max-sm:h-60 max-sm:flex-none">
          <div className="relative flex min-h-0 flex-1 items-center justify-center bg-stage p-4">
            {url !== null && (
              <img
                src={url}
                alt="The picture as it is exported"
                draggable={false}
                className={cn("block max-h-full max-w-full outline outline-border transition-opacity", !background && "bg-checker", painting && "opacity-40 delay-200")}
              />
            )}

            {failure !== null && !painting && <p role="alert" className="max-w-96 text-center text-xs text-pretty text-muted-foreground">{failure}</p>}

            {painting && <p role="status" className="absolute inset-x-0 bottom-0 p-3 text-center text-xs text-muted-foreground">Painting</p>}
          </div>

          {shot !== null && shot.notes.length > 0 && (
            <section aria-labelledby={notesId} className="flex max-h-28 shrink-0 flex-col gap-1 overflow-y-auto border-t px-3 py-2 text-xs">
              <h3 id={notesId} className="font-semibold">Left out, or not exact</h3>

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
        <p className="mr-auto min-w-0 sm:truncate text-xs text-muted-foreground tabular-nums">
          {isReady && `${file}, ${formatScreen(shot.size)}, ${formatBytes(shot.file.size)}`}
        </p>

        <Button variant="outline" disabled={!isReady} focusableWhenDisabled onClick={() => shot !== null && downloadFile(PNG_FILE, file, shot.file)}>
          <Download className="size-3.5" />
          Download
        </Button>

        <Button data-first-focus disabled={!isReady} focusableWhenDisabled onClick={() => shot !== null && void copyFile(shot.file, "Copied the picture")}>
          <Copy className="size-3.5" />
          Copy
        </Button>
      </DialogFooter>
    </>
  );
}

export default PictureExport;
