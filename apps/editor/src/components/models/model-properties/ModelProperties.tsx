import type { JSX } from "react";

import type { ITextDrawsProps } from "../../../core/types/props/textdraws.props.type.ts";

import { isPreviewFont } from "@satd/model";
import { NUMBER_FIELDS } from "../../../core/consts/fields.const.ts";
import { NO_VEHICLE_COLOR } from "../../../core/consts/vehicle.const.ts";
import { EAsk } from "../../../core/enums/ask.enum.ts";
import { EProperty } from "../../../core/enums/property.enum.ts";
import { isVehicleNumber } from "../../../core/model/number.helper.ts";
import { toModelNumber } from "../../../core/preview/command.helper.ts";
import { toSetEdit } from "../../../core/properties/edit.helper.ts";
import { getSharedIgnoredReason } from "../../../core/properties/ignored.helper.ts";
import { changeField, getSharedField } from "../../../core/properties/readers.helper.ts";
import NumberProperty from "../../properties/number-property/NumberProperty.tsx";
import PropertyRow from "../../properties/property-row/PropertyRow.tsx";
import PropertySection from "../../properties/property-section/PropertySection.tsx";
import ModelNote from "../model-note/ModelNote.tsx";
import ModelPicker from "../model-picker/ModelPicker.tsx";
import ModelView from "../model-view/ModelView.tsx";
import VehicleColorProperty from "../vehicle-color-property/VehicleColorProperty.tsx";



/**
 * @description
 * The section of the properties that says what the selected TextDraws show as model previews: the model, how it is turned,
 * how far the camera stands, and the two colors of a vehicle. On top is a small view of the first of them, to turn it by hand.
 *
 * Only a vehicle has colors, so their fields show while one of the models is a vehicle, and while a TextDraw has a color set
 * that nothing uses, which is then marked. The game wants both: with only one of them set, or none, it is said what it does.
 * What is selected beside the previews has no part in it: the model of a card is that of its picture, whatever its texts keep.
 * A TextDraw that is no preview has all of this too, and the game reads none of it, which is marked beside the heading.
 *
 * @param props - The selected TextDraws
 * @returns The rendered section
 */
function ModelProperties(props: ITextDrawsProps): JSX.Element {
  const { textdraws } = props;
  const shown = textdraws.find(textdraw => isPreviewFont(textdraw.font));
  const ignored = getSharedIgnoredReason(EProperty.PREVIEW, textdraws);
  const vehicles = textdraws.filter(({ font, preview }) => isPreviewFont(font) && isVehicleNumber(toModelNumber(preview.model)));
  const hasColors = vehicles.length > 0 || textdraws.some(({ preview }) => preview.vehicleColors.some(color => color !== NO_VEHICLE_COLOR));
  const isUnpainted = vehicles.some(({ preview }) => preview.vehicleColors.includes(NO_VEHICLE_COLOR));
  const unused = ignored === null ? getSharedIgnoredReason(EProperty.VEHICLE_COLORS, textdraws) : null;

  return (
    <PropertySection title="Model preview" ignored={ignored}>
      {shown !== undefined && <ModelView textdraw={shown} />}

      <PropertyRow label="Model">
        <ModelPicker value={getSharedField(textdraws, NUMBER_FIELDS.model)} asks={EAsk.MODEL} onPick={model => changeField(NUMBER_FIELDS.model, toSetEdit(NUMBER_FIELDS.model, model))} />
      </PropertyRow>

      <PropertyRow label="Number">
        <NumberProperty textdraws={textdraws} field={NUMBER_FIELDS.model} />
      </PropertyRow>

      {shown !== undefined && <ModelNote id={shown.id} model={toModelNumber(shown.preview.model)} />}

      <PropertyRow label="Rotation">
        <NumberProperty textdraws={textdraws} field={NUMBER_FIELDS.rotationX} />
        <NumberProperty textdraws={textdraws} field={NUMBER_FIELDS.rotationY} />
      </PropertyRow>

      <PropertyRow label="">
        <NumberProperty textdraws={textdraws} field={NUMBER_FIELDS.rotationZ} />
        <span className="flex-1" />
      </PropertyRow>

      <PropertyRow label="Zoom">
        <NumberProperty textdraws={textdraws} field={NUMBER_FIELDS.zoom} />
      </PropertyRow>

      {hasColors && (
        <>
          <PropertyRow label="Color 1" ignored={unused}>
            <VehicleColorProperty textdraws={textdraws} field={NUMBER_FIELDS.vehicleColor1} />
          </PropertyRow>

          <PropertyRow label="Color 2" ignored={unused}>
            <VehicleColorProperty textdraws={textdraws} field={NUMBER_FIELDS.vehicleColor2} />
          </PropertyRow>

          {isUnpainted && <p data-slot="unpainted" className="text-[0.6875rem] leading-4 text-muted-foreground">Set both colors to paint the vehicle. The game gives it a pair of its own until then.</p>}
        </>
      )}
    </PropertySection>
  );
}

export default ModelProperties;
