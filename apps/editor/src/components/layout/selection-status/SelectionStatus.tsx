import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import { t } from "@satd/language";
import { useEffect, useRef } from "react";
import { getSelectedTextDraws } from "../../../core/document/selection.helper.ts";
import { getGroupTitle } from "../../../core/group/name.helper.ts";
import { readScreenLayout } from "../../../core/layout/screen.helper.ts";
import { getTextDrawKind } from "../../../core/textdraw/kind.helper.ts";
import { describeSize } from "../../../core/view/size.helper.ts";
import { useScreenLayout } from "../../../hooks/screen-layout.hook.ts";
import { useSelectedGroup } from "../../../hooks/selected-group.hook.ts";
import { useSelectedTextDraws } from "../../../hooks/selected-textdraws.hook.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { followDrag } from "../../../state/stores.helper.ts";
import GroupIcon from "../../generic/group-icon/GroupIcon.tsx";
import KindIcon from "../../generic/kind-icon/KindIcon.tsx";



/**
 * @description
 * What is selected, in the status bar: the kind and the name of the one TextDraw that is, or the name of the one group, and how large it is on the game's screen,
 * in canvas units and in pixels of the target screen, told apart as where the pointer is. Of several it is the size of the rectangle around them all.
 * The size goes along with a drag on the canvas, without rendering.
 * In a narrow window the pixels go first, as those of the pointer do, so that the name stays one that can be read, and then the whole of it.
 *
 * @returns The rendered selection, or null while nothing is selected
 */
function SelectionStatus(): TNullable<JSX.Element> {
  const textdraws = useSelectedTextDraws();
  const group = useSelectedGroup();
  const layout = useScreenLayout();
  const unitsRef = useRef<HTMLSpanElement>(null);
  const pixelsRef = useRef<HTMLSpanElement>(null);
  const size = describeSize(textdraws, layout, useDocumentStore.getState());
  const [first] = textdraws;

  useEffect(() => followDrag((state) => {
    const next = describeSize(getSelectedTextDraws(state), readScreenLayout(), state);

    if (next !== null && unitsRef.current !== null && pixelsRef.current !== null) {
      unitsRef.current.textContent = t("layout.sizeUnits", { size: next.units });
      pixelsRef.current.textContent = next.pixels;
    }
  }), []);

  if (size === null || first === undefined) {
    return null;
  }

  return (
    <div className="ms-2 flex min-w-0 items-center gap-3 max-md:hidden">
      {group !== null && (
        <span title={t("layout.selectionStatus.selection")} className="flex min-w-0 items-center gap-1.5 text-foreground">
          <GroupIcon copy={group.copy} className="size-3.5 shrink-0" />
          <span dir="auto" className="max-w-32 truncate">{getGroupTitle(group)}</span>
        </span>
      )}

      {group === null && textdraws.length === 1 && (
        <span title={t("layout.selectionStatus.selection")} className="flex min-w-0 items-center gap-1.5 text-foreground">
          <KindIcon kind={getTextDrawKind(first)} className="size-3.5 shrink-0" />
          <span dir="auto" className="max-w-32 truncate">{first.name}</span>
        </span>
      )}

      <span ref={unitsRef} title={t("layout.sizeOfTheSelectionInCanvasUnits")} className="shrink-0 text-foreground">{t("layout.sizeUnits", { size: size.units })}</span>
      <span aria-hidden="true" className="h-3.5 w-px shrink-0 bg-border max-xl:hidden" />
      <span ref={pixelsRef} title={t("layout.sizeOfTheSelectionInPixelsOf")} className="shrink-0 max-xl:hidden">{size.pixels}</span>
    </div>
  );
}

export default SelectionStatus;
