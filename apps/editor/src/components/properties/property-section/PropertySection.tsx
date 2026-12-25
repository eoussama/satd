import type { JSX } from "react";

import type { IPropertySectionProps } from "../../../core/types/props/property-section.props.type.ts";

import { useId } from "react";
import IgnoredMark from "../ignored-mark/IgnoredMark.tsx";



/**
 * @description
 * A section of the properties panel: properties that belong together, under a heading that names them.
 * A section the game ignores as a whole for what is selected is marked beside its heading, with why.
 *
 * @param props - The property section props
 * @returns The rendered section
 */
function PropertySection(props: IPropertySectionProps): JSX.Element {
  const { title, ignored = null, children } = props;
  const id = useId();

  return (
    <section aria-labelledby={id} data-ignored={ignored === null ? undefined : ""} className="flex flex-col gap-1.5 border-b px-3 py-2.5">
      <div className="flex h-5 items-center gap-1">
        <h3 id={id} className="text-xs font-semibold">{title}</h3>
        {ignored !== null && <IgnoredMark subject={title} reason={ignored} />}
      </div>

      {children}
    </section>
  );
}

export default PropertySection;
