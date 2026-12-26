import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import type { IPropertySectionProps } from "../../../core/types/props/property-section.props.type.ts";

import { useId } from "react";
import { cn } from "../../../core/utils/cn.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import IgnoredMark from "../ignored-mark/IgnoredMark.tsx";



/**
 * @description
 * A section of the properties panel: properties that belong together, under a heading that names them.
 * A section the game ignores as a whole for what is selected is left out, unless the settings have it shown.
 * It is then marked beside its heading, with why, and what is in it is dimmed, its heading included,
 * until the pointer or the focus is in it. For somebody whose system asks for more contrast nothing is dimmed.
 *
 * @param props - The property section props
 * @returns The rendered section, or null when it is left out
 */
function PropertySection(props: IPropertySectionProps): TNullable<JSX.Element> {
  const { title, ignored = null, children } = props;
  const id = useId();
  const shown = useSettingsStore(state => ignored === null || state.settings.editor.showIgnored);

  if (!shown) {
    return null;
  }

  return (
    <section aria-labelledby={id} data-ignored={ignored === null ? undefined : ""} className={cn("flex flex-col gap-1.5 border-b px-3 py-2.5", ignored !== null && "*:opacity-50 focus-within:*:opacity-100 hover:*:opacity-100 contrast-more:*:opacity-100")}>
      <div className="flex h-5 items-center gap-1">
        <h3 id={id} className="text-xs font-semibold">{title}</h3>
        {ignored !== null && <IgnoredMark subject={title} reason={ignored} />}
      </div>

      {children}
    </section>
  );
}

export default PropertySection;
