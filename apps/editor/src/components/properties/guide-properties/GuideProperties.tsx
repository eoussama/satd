import type { JSX } from "react";

import type { IGuidePropertiesProps } from "../../../core/types/props/guide-properties.props.type.ts";

import { EAxis, tidy } from "@satd/snap";
import { SeparatorHorizontal, SeparatorVertical, Trash2 } from "lucide-react";
import { useCallback, useLayoutEffect, useRef } from "react";
import { GUIDE_LIMIT } from "../../../core/consts/guide.const.ts";
import { EAsk } from "../../../core/enums/ask.enum.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { ESide } from "../../../core/enums/side.enum.ts";
import { changeGuide, readGuideList } from "../../../core/guide/change.helper.ts";
import { findGuide, getGuideWay, moveGuide } from "../../../core/guide/guide.helper.ts";
import { getGuides, withGuides } from "../../../core/guide/keep.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useGuideStore } from "../../../state/guide.state.ts";
import { usePropertiesStore } from "../../../state/properties.state.ts";
import CommandButton from "../../generic/command-button/CommandButton.tsx";
import NumberField from "../../generic/number-field/NumberField.tsx";
import PropertyRow from "../property-row/PropertyRow.tsx";
import PropertySection from "../property-section/PropertySection.tsx";



/**
 * @description
 * What the properties panel shows while a guide is selected: which way it runs, the button that deletes it, and where it is, in canvas units.
 * The number is changed every way a position of a TextDraw is, each as one step, and goes along while the guide is dragged on the canvas.
 * It takes the caret when it is asked for, as a double click on the guide does.
 *
 * @param props - The guide properties props
 * @returns The rendered properties
 */
function GuideProperties(props: IGuidePropertiesProps): JSX.Element {
  const { guide } = props;
  const { axis, id, position } = guide;
  const Icon = axis === EAxis.X ? SeparatorVertical : SeparatorHorizontal;
  const name = `${getGuideWay(axis)} guide`;
  const letter = axis.toUpperCase();
  const ref = useRef<HTMLDivElement>(null);
  const asked = usePropertiesStore(state => state.asked === EAsk.GUIDE);

  const follow = useCallback((show: (value: number) => void) => useGuideStore.subscribe(({ moved }, previous) => {
    if (moved?.id === id) {
      show(moved.position);
    }
    else if (previous.moved?.id === id) {
      show(findGuide(readGuideList(), id)?.position ?? previous.moved.position);
    }
  }), [id]);

  useLayoutEffect(() => {
    const field = ref.current?.querySelector("input") ?? null;

    if (asked && field !== null) {
      field.focus();
      field.select();
      usePropertiesStore.getState().answer();
    }
  }, [asked]);

  return (
    <div className="flex flex-col">
      <div className="flex h-9 shrink-0 items-center gap-2 border-b pr-2 pl-3">
        <Icon className="size-3.5 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate text-xs font-medium">{name}</span>

        <CommandButton command={ECommand.DELETE} small align={ESide.RIGHT}>
          <Trash2 />
        </CommandButton>
      </div>

      <PropertySection title="Place">
        <PropertyRow label="Position">
          <div ref={ref} className="flex min-w-0 flex-1">
            <NumberField
              label={letter}
              title={`Position ${letter}`}
              hint="Where the guide is, in canvas units."
              value={position}
              follow={follow}
              step={1}
              min={-GUIDE_LIMIT}
              max={GUIDE_LIMIT}
              onSet={value => changeGuide(id, value)}
              onStep={(delta, burst) => changeGuide(id, tidy(position + delta, position, delta), `guide:${burst}`)}
              onScrubStart={() => useDocumentStore.getState().beginGesture("Move guide")}
              onScrub={delta => useDocumentStore.getState().updateGesture((document) => {
                const guides = getGuides(document);
                const from = findGuide(guides, id)?.position ?? position;

                return withGuides(document, moveGuide(guides, id, tidy(from + delta, from, delta)));
              })}
              onScrubEnd={keep => keep ? useDocumentStore.getState().commitGesture() : useDocumentStore.getState().cancelGesture()}
            />
          </div>
        </PropertyRow>
      </PropertySection>
    </div>
  );
}

export default GuideProperties;
