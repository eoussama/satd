import type { JSX } from "react";

import { t } from "@satd/language";
import { ALIGN_IDS, DISTRIBUTE_IDS, FLIP_IDS, ORDER_IDS } from "../../../core/consts/arrange.const.ts";
import AlignTarget from "../align-target/AlignTarget.tsx";
import ArrangeGroup from "../arrange-group/ArrangeGroup.tsx";
import PropertyRow from "../property-row/PropertyRow.tsx";
import PropertySection from "../property-section/PropertySection.tsx";



/**
 * @description
 * The section of the properties that arranges several selected TextDraws, in rows like every other section: align them across and down,
 * move them in the order they are drawn in, and space them out or mirror the pictures among them.
 * The end of its heading says what they are aligned and spaced out to.
 *
 * @returns The rendered section
 */
function ArrangeSection(): JSX.Element {
  return (
    <PropertySection title={t("properties.arrangeSection.arrange")} action={<AlignTarget />}>
      <PropertyRow label={t("properties.arrangeSection.align")}>
        <ArrangeGroup commands={ALIGN_IDS.slice(0, 3)} />
        <ArrangeGroup commands={ALIGN_IDS.slice(3)} />
      </PropertyRow>

      <PropertyRow label={t("properties.arrangeSection.order")}>
        <ArrangeGroup commands={ORDER_IDS} />
      </PropertyRow>

      <PropertyRow label={t("properties.arrangeSection.spaceOut")}>
        <ArrangeGroup commands={DISTRIBUTE_IDS} fills={false} />

        <div className="flex flex-1 items-center justify-end gap-1.5">
          <span className="text-xs text-muted-foreground">{t("properties.arrangeSection.mirror")}</span>
          <ArrangeGroup commands={FLIP_IDS} fills={false} />
        </div>
      </PropertyRow>
    </PropertySection>
  );
}

export default ArrangeSection;
