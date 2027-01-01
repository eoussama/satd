import type { JSX } from "react";

import { t } from "@satd/language";
import { Info } from "lucide-react";
import { useRef } from "react";
import { useSheetField } from "../../../hooks/sheet-field.hook.ts";
import { useSheetStore } from "../../../state/sheet.state.ts";
import ColorPicker from "../../generic/color-picker/ColorPicker.tsx";
import { Popover, PopoverContent } from "../../ui/popover.tsx";
import ProblemList from "../problem-list/ProblemList.tsx";



/**
 * @description
 * How many colors were picked in the text, by all the fields there ever were. A drag over the picker goes through many of them
 * and is one step of the history, which is told from the others by this count.
 */
let picks = 0;

/**
 * @description
 * The text of the document, to read and to type in, with what was just written into it for the user to know, and what is wrong with it under it.
 * The picker of colors opens beside a color of the text whose square is clicked, and writes in its place.
 * It is loaded once the panel is opened first, with the editor of code it is made with.
 *
 * @returns The rendered field
 */
function SheetField(): JSX.Element {
  const { ref, problems, picked, goTo, paint, endColor } = useSheetField();
  const note = useSheetStore(state => state.note);
  const beforeRef = useRef(0);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={ref} data-slot="sheet-field" className="min-h-0 flex-1 overflow-hidden" />

      {note !== null && (
        <p role="status" className="flex shrink-0 gap-2 border-t px-3 py-1.5 text-xs text-pretty text-muted-foreground">
          <Info className="mt-px size-3.5 shrink-0" />
          {note}
        </p>
      )}

      <ProblemList problems={problems} onPick={goTo} />

      <Popover open={picked !== null} onOpenChange={open => !open && endColor()}>
        {picked !== null && (
          <PopoverContent aria-label={t("sheet.sheetField.color")} side="bottom" align="start" sideOffset={6} anchor={{ getBoundingClientRect: picked.place }} finalFocus={false}>
            <ColorPicker
              color={picked.color}
              onStart={() => {
                beforeRef.current = picked.color;
                picks++;
              }}
              onChange={color => paint(color, `color-${picks}`)}
              onEnd={keep => !keep && paint(beforeRef.current, `color-${picks}`)}
              onPick={color => paint(color, `color-${++picks}`)}
            />
          </PopoverContent>
        )}
      </Popover>
    </div>
  );
}

export default SheetField;
