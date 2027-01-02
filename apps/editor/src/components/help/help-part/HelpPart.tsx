import type { JSX } from "react";

import type { IHelpPartProps } from "../../../core/types/props/help-part.props.type.ts";

import { useId } from "react";



/**
 * @description
 * A part of the lists of the help, with its heading
 *
 * @param props - The help part props
 * @returns The rendered part
 */
function HelpPart(props: IHelpPartProps): JSX.Element {
  const { title, action, children } = props;
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className="flex flex-col border-b px-2 py-2.5 last:border-b-0">
      <div className="flex min-h-6 items-center px-2 pb-1">
        <h3 id={titleId} className="flex-1 text-xs font-semibold">{title}</h3>
        {action}
      </div>

      {children}
    </section>
  );
}

export default HelpPart;
