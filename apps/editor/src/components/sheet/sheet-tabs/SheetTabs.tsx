import type { ComponentType, JSX } from "react";

import type { TSheetTab } from "../../../core/enums/sheet-tab.enum.ts";
import type { ISheetTabsProps } from "../../../core/types/props/sheet-tabs.props.type.ts";

import { createElement, useLayoutEffect, useState } from "react";
import { ESheetTab } from "../../../core/enums/sheet-tab.enum.ts";
import ScriptPanel from "../script-panel/ScriptPanel.tsx";
import TextPanel from "../text-panel/TextPanel.tsx";



/**
 * @description
 * What each tab shows
 */
const PARTS: Readonly<Record<TSheetTab, ComponentType>> = { [ESheetTab.TEXT]: TextPanel, [ESheetTab.PAWN]: ScriptPanel };

/**
 * @description
 * What is under the header of the panel of the text: the part of the tab that shows, and the one of the other tab once it showed since the panel was opened.
 * That one is only hidden: it stays as it was left, scrolled where it was. A part that was not looked at yet is not there and costs nothing.
 *
 * @param props - The sheet tabs props
 * @returns The rendered parts
 */
function SheetTabs(props: ISheetTabsProps): JSX.Element {
  const { tab, id } = props;
  const [seen, setSeen] = useState<ReadonlyArray<TSheetTab>>([tab]);

  if (!seen.includes(tab)) {
    setSeen([...seen, tab]);
  }

  // The focus would go with the part that is hidden, as when a shortcut shows the other from inside it, and the keyboard would start over
  // from the top of the window. It goes to the tab that shows now.
  useLayoutEffect(() => {
    if (document.activeElement?.closest("[role=tabpanel][hidden]") != null) {
      document.getElementById(`${id}-${tab}`)?.focus();
    }
  }, [tab, id]);

  return (
    <>
      {Object.values(ESheetTab).filter(part => part === tab || seen.includes(part)).map(part => (
        <div key={part} id={`${id}-${part}-panel`} role="tabpanel" aria-labelledby={`${id}-${part}`} hidden={part !== tab} className="flex min-h-0 flex-1 flex-col">
          {createElement(PARTS[part])}
        </div>
      ))}
    </>
  );
}

export default SheetTabs;
