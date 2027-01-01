import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import type { IPartSectionProps } from "../../../core/types/props/part-section.props.type.ts";

import { t } from "@satd/language";
import { PIECE_TITLES } from "../../../core/consts/piece.const.ts";
import PropertySection from "../../properties/property-section/PropertySection.tsx";
import ByHand from "../by-hand/ByHand.tsx";



/**
 * @description
 * What stands over the properties of a part of something ready-made that is selected by itself: what it is in, and what of it was changed by hand,
 * which no setting of the whole touches anymore until it is put back
 *
 * @param props - The part section props
 * @returns The rendered section, or null where nothing is selected
 */
function PartSection(props: IPartSectionProps): TNullable<JSX.Element> {
  const { parts: [first, ...others] } = props;

  return first === undefined
    ? null
    : (
        <PropertySection title={t("pieces.partSection.inAPiecetitles", { pieceTitles: PIECE_TITLES[first.group.piece.kind] })}>
          {others.length === 0 && <ByHand meant={first} />}
        </PropertySection>
      );
}

export default PartSection;
