import type { JSX } from "react";

import type { ITextDrawSectionProps } from "../../../core/types/props/textdraw-section.props.type.ts";

import { t } from "@satd/language";
import { isPreviewFont } from "@satd/model";
import { KIND_COLOR_FIELDS } from "../../../core/consts/fields.const.ts";
import { NUMBER_FIELDS } from "../../../core/consts/number-fields.const.ts";
import { NO_VEHICLE_COLOR } from "../../../core/consts/vehicle.const.ts";
import { EAsk } from "../../../core/enums/ask.enum.ts";
import { EProperty } from "../../../core/enums/property.enum.ts";
import { isVehicleNumber } from "../../../core/model/number.helper.ts";
import { toModelNumber } from "../../../core/preview/command.helper.ts";
import { toSetEdit } from "../../../core/properties/edit.helper.ts";
import { getSharedIgnoredReason } from "../../../core/properties/ignored.helper.ts";
import { nameField } from "../../../core/properties/meaning.helper.ts";
import { changeField, getSharedField } from "../../../core/properties/readers.helper.ts";
import ColorProperty from "../../properties/color-property/ColorProperty.tsx";
import FontProperty from "../../properties/font-property/FontProperty.tsx";
import NumberProperty from "../../properties/number-property/NumberProperty.tsx";
import PropertyRow from "../../properties/property-row/PropertyRow.tsx";
import PropertySection from "../../properties/property-section/PropertySection.tsx";
import ModelNote from "../model-note/ModelNote.tsx";
import ModelPicker from "../model-picker/ModelPicker.tsx";
import ModelView from "../model-view/ModelView.tsx";
import VehicleColorProperty from "../vehicle-color-property/VehicleColorProperty.tsx";



/**
 * @description
 * What the row of the two colors of a vehicle is called, which is what its fields are called by first
 */
const PAINT = t("models.paint");

/**
 * @description
 * What the row of the three angles is called, which is what its fields are called by first
 */
const TURN = t("models.turn");

/**
 * @description
 * The section of the properties that says what the selected TextDraws show as model previews: the model, by its name and its number, how it is turned,
 * how far the camera stands, the two colors of a vehicle, and the tint. On top is a small view of the first of them, to turn it by hand.
 *
 * Only a vehicle has colors, so their fields show while one of the models is a vehicle, and while a TextDraw has a color set
 * that nothing uses, which is then marked. The game wants both: with only one of them set, or none, it is said what it does.
 * What is selected beside the previews has no part in it: the model of a card is that of its picture, whatever its texts keep.
 * A TextDraw that is no preview has all of this too, and the game reads none of it, which is marked beside the heading.
 *
 * @param props - The model properties props
 * @returns The rendered section
 */
function ModelProperties(props: ITextDrawSectionProps): JSX.Element {
  const { textdraws, hasFont = false } = props;
  const shown = textdraws.find(textdraw => isPreviewFont(textdraw.font));
  const ignored = getSharedIgnoredReason(EProperty.PREVIEW, textdraws);
  const vehicles = textdraws.filter(({ font, preview }) => isPreviewFont(font) && isVehicleNumber(toModelNumber(preview.model)));
  const hasColors = vehicles.length > 0 || textdraws.some(({ preview }) => preview.vehicleColors.some(color => color !== NO_VEHICLE_COLOR));
  const isUnpainted = vehicles.some(({ preview }) => preview.vehicleColors.includes(NO_VEHICLE_COLOR));
  const unused = ignored === null ? getSharedIgnoredReason(EProperty.VEHICLE_COLORS, textdraws) : null;

  return (
    <PropertySection title={t("models.modelProperties.model")} ignored={ignored}>
      {shown !== undefined && <ModelView textdraw={shown} />}

      <div className="flex items-center gap-1.5">
        <div className="min-w-0 flex-1">
          <ModelPicker value={getSharedField(textdraws, NUMBER_FIELDS.model)} asks={EAsk.MODEL} onPick={model => changeField(NUMBER_FIELDS.model, toSetEdit(NUMBER_FIELDS.model, model))} />
        </div>

        <div className="flex w-18 shrink-0">
          <NumberProperty textdraws={textdraws} field={NUMBER_FIELDS.model} />
        </div>
      </div>

      {shown !== undefined && <ModelNote id={shown.id} model={toModelNumber(shown.preview.model)} />}

      <PropertyRow label={TURN}>
        {/* Three share the row, a little closer than two do, so that every whole angle is read whole, as -135 is. */}
        <div className="flex min-w-0 flex-1 flex-wrap gap-1 *:min-w-10">
          {[NUMBER_FIELDS.rotationX, NUMBER_FIELDS.rotationY, NUMBER_FIELDS.rotationZ].map(field => (
            <NumberProperty key={field.title} textdraws={textdraws} field={field} title={nameField(TURN, field.title)} />
          ))}
        </div>
      </PropertyRow>

      <PropertyRow label={t("models.modelProperties.zoom")}>
        <NumberProperty textdraws={textdraws} field={NUMBER_FIELDS.zoom} />
      </PropertyRow>

      {hasColors && (
        <PropertyRow label={PAINT} ignored={unused}>
          {[NUMBER_FIELDS.vehicleColor1, NUMBER_FIELDS.vehicleColor2].map(field => (
            <VehicleColorProperty key={field.title} textdraws={textdraws} field={field} title={nameField(PAINT, field.title)} />
          ))}
        </PropertyRow>
      )}

      {hasColors && isUnpainted && <p data-slot="unpainted" className="text-[0.6875rem] leading-4 text-pretty text-muted-foreground">{t("models.setBothColorsToPaintTheVehicle")}</p>}

      {shown !== undefined && (
        <PropertyRow label={t("models.modelProperties.tint")}>
          <ColorProperty textdraws={textdraws} field={KIND_COLOR_FIELDS.model} />
        </PropertyRow>
      )}

      {hasFont && <FontProperty textdraws={textdraws} />}
    </PropertySection>
  );
}

export default ModelProperties;
