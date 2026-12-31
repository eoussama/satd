import type { JSX } from "react";

import type { IPrefabPartProps } from "../../../core/types/props/prefab-part.props.type.ts";



/**
 * @description
 * A part of the picker for prefabs, under its heading: what comes ready-made, or what is the user's own
 *
 * @param props - The prefab part props
 * @returns The rendered part
 */
function PrefabPart(props: IPrefabPartProps): JSX.Element {
  const { title, children } = props;

  return (
    <section aria-label={title}>
      <h3 className="px-1.25 pt-0.5 pb-1 text-[0.6875rem] leading-4 font-medium text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

export default PrefabPart;
