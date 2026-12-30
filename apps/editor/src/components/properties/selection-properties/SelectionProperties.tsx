import type { TNullable } from "@eoussama/core";
import type { TScope } from "@satd/model";
import type { JSX } from "react";

import type { TProperty } from "../../../core/enums/property.enum.ts";
import type { ITextDrawsProps } from "../../../core/types/props/textdraws.props.type.ts";

import { isPreviewFont, isSpriteFont, isTextFont } from "@satd/model";
import { CopyPlus, Trash2 } from "lucide-react";
import { COLOR_FIELDS, FONT_FIELD, NUMBER_FIELDS, TEXTURE_FIELD, TOGGLE_FIELDS } from "../../../core/consts/fields.const.ts";
import { KINDS } from "../../../core/consts/kind.const.ts";
import { FONT_OPTIONS, SCOPE_OPTIONS } from "../../../core/consts/options.const.ts";
import { SCOPE_TITLES } from "../../../core/consts/scope.const.ts";
import { EAsk } from "../../../core/enums/ask.enum.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { EProperty } from "../../../core/enums/property.enum.ts";
import { ESide } from "../../../core/enums/side.enum.ts";
import { setScope } from "../../../core/layers/reorder.helper.ts";
import { changeSelection, toSetEdit } from "../../../core/properties/edit.helper.ts";
import { getSharedIgnoredReason } from "../../../core/properties/ignored.helper.ts";
import { describeEdge, getSharedTextSizeMeaning, nameTextSize } from "../../../core/properties/meaning.helper.ts";
import { getShared, isMixed } from "../../../core/properties/mixed.helper.ts";
import { getTextDrawKind } from "../../../core/textdraw/kind.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import CommandButton from "../../generic/command-button/CommandButton.tsx";
import KindIcon from "../../generic/kind-icon/KindIcon.tsx";
import ModelProperties from "../../models/model-properties/ModelProperties.tsx";
import AlignmentProperty from "../alignment-property/AlignmentProperty.tsx";
import ArrangeBar from "../arrange-bar/ArrangeBar.tsx";
import ColorProperty from "../color-property/ColorProperty.tsx";
import NameProperty from "../name-property/NameProperty.tsx";
import NumberProperty from "../number-property/NumberProperty.tsx";
import PropertyRow from "../property-row/PropertyRow.tsx";
import PropertySection from "../property-section/PropertySection.tsx";
import SelectProperty from "../select-property/SelectProperty.tsx";
import SolidNote from "../solid-note/SolidNote.tsx";
import TextProperty from "../text-property/TextProperty.tsx";
import ToggleProperty from "../toggle-property/ToggleProperty.tsx";



/**
 * @description
 * The properties of the selected TextDraws: every value the game is given for a TextDraw, grouped as a scripter thinks of them.
 *
 * - On top, what is selected, its kind when the selection has one, and the buttons that duplicate and delete it.
 *   A name too long for the panel is cut, and whole in its tooltip, and the kind stays beside it.
 * - Under it, while several are selected, the bar that arranges them.
 * - Identity: the name, the scope, and the font, which is also the kind.
 * - Text: the text as a script passes it, and beside it, while texts and sprites are selected together, the texture the sprites name with theirs.
 * - Layout: the position, the letter size and the alignment.
 * - Text size: its two values, each called by what it means for the alignment and the font of what is selected,
 *   a right edge, a width or a height, and whether a click is taken, which the text size places.
 * - Appearance: the color, with a note under it for a sprite the game draws solid whatever its alpha, the box and its color, the outline and the shadow with which of the two is in effect,
 *   the background color, and whether letters take their own width.
 * - Model preview: the model, how it is turned, how far the camera stands, and the colors of a vehicle.
 *   It comes right after the identity for a model preview, which is about nothing else, and last for anything else.
 *
 * A value several TextDraws share shows, values that differ show as Mixed, and an edit applies to all of them.
 * A property the game reads for some of what is selected and not for the rest is that of those alone: the letter size is the one of the texts.
 * A property the game does not read for what is selected is left out, or marked as ignored, with why, when the settings
 * have it shown. It can then still be edited.
 *
 * @param props - The selection properties props
 * @returns The rendered properties
 */
function SelectionProperties(props: ITextDrawsProps): JSX.Element {
  const { textdraws } = props;
  const [first] = textdraws;
  const kind = getShared(textdraws, getTextDrawKind);
  const size = getSharedTextSizeMeaning(textdraws);
  const hasText = textdraws.some(textdraw => isTextFont(textdraw.font));
  const hasSprites = textdraws.some(textdraw => isSpriteFont(textdraw.font));
  // What a model preview is about comes first where there is one, and last where nothing reads it.
  const isPreview = textdraws.some(textdraw => isPreviewFont(textdraw.font));
  const subject = textdraws.length === 1 && first !== undefined ? first.name : `${textdraws.length} TextDraws`;

  /**
   * @description
   * Tell why the game ignores a property for everything that is selected, if it does
   *
   * @param property - The property
   * @returns Why it is ignored, or null when the game reads it for one of the selected TextDraws
   */
  const ignored = (property: TProperty): TNullable<string> => getSharedIgnoredReason(property, textdraws);

  /**
   * @description
   * Give the selected TextDraws a scope, as one step that says which
   *
   * @param scope - The scope
   */
  const onScope = (scope: TScope): void => {
    const { selection, change } = useDocumentStore.getState();

    change(`Make ${SCOPE_TITLES[scope].toLowerCase()}`, document => setScope(document, selection, scope));
  };

  return (
    <div className="flex flex-col">
      <div className="flex h-9 shrink-0 items-center gap-2 border-b pr-2 pl-3">
        {!isMixed(kind) && <KindIcon kind={kind} className="size-3.5 shrink-0 text-muted-foreground" />}

        <div className="flex min-w-0 flex-1 items-baseline text-xs font-medium">
          <span className="truncate" title={subject}>{subject}</span>

          {!isMixed(kind) && (
            <>
              <span className="sr-only">, </span>
              <span className="ml-1.5 shrink-0 font-normal text-muted-foreground">{KINDS[kind].title}</span>
            </>
          )}
        </div>

        <CommandButton command={ECommand.DUPLICATE} small align={ESide.RIGHT}>
          <CopyPlus />
        </CommandButton>

        <CommandButton command={ECommand.DELETE} small align={ESide.RIGHT}>
          <Trash2 />
        </CommandButton>
      </div>

      {textdraws.length > 1 && <ArrangeBar />}

      <PropertySection title="Identity">
        <PropertyRow label="Name">
          <NameProperty textdraws={textdraws} />
        </PropertyRow>

        <PropertyRow label="Scope">
          <SelectProperty title="Scope" value={getShared(textdraws, textdraw => textdraw.scope)} options={SCOPE_OPTIONS} onChange={onScope} />
        </PropertyRow>

        <PropertyRow label="Font">
          <SelectProperty
            title="Font"
            value={getShared(textdraws, FONT_FIELD.read)}
            options={FONT_OPTIONS}
            onChange={font => changeSelection(FONT_FIELD.action, toSetEdit(FONT_FIELD, font))}
          />
        </PropertyRow>
      </PropertySection>

      {isPreview && <ModelProperties textdraws={textdraws} />}

      <PropertySection title="Text" ignored={ignored(EProperty.TEXT)}>
        <TextProperty textdraws={textdraws} />
      </PropertySection>

      {hasText && hasSprites && (
        <PropertySection title="Texture">
          <TextProperty textdraws={textdraws} field={TEXTURE_FIELD} />
        </PropertySection>
      )}

      <PropertySection title="Layout">
        <PropertyRow label="Position">
          <NumberProperty textdraws={textdraws} field={NUMBER_FIELDS.positionX} />
          <NumberProperty textdraws={textdraws} field={NUMBER_FIELDS.positionY} />
        </PropertyRow>

        <PropertyRow label="Letter size" ignored={ignored(EProperty.LETTER_SIZE)}>
          <NumberProperty textdraws={textdraws} field={NUMBER_FIELDS.letterX} />
          <NumberProperty textdraws={textdraws} field={NUMBER_FIELDS.letterY} />
        </PropertyRow>

        <PropertyRow label="Alignment" ignored={ignored(EProperty.ALIGNMENT)}>
          <AlignmentProperty textdraws={textdraws} />
        </PropertyRow>
      </PropertySection>

      <PropertySection title="Text size">
        <PropertyRow label={size.x.label}>
          <NumberProperty textdraws={textdraws} field={NUMBER_FIELDS.sizeX} title={nameTextSize(size.x.label, "X")} hint={size.x.hint} />
        </PropertyRow>

        <PropertyRow label={size.y.label}>
          <NumberProperty textdraws={textdraws} field={NUMBER_FIELDS.sizeY} title={nameTextSize(size.y.label, "Y")} hint={size.y.hint} />
        </PropertyRow>

        <PropertyRow label="Selectable">
          <ToggleProperty textdraws={textdraws} field={TOGGLE_FIELDS.selectable} />
        </PropertyRow>
      </PropertySection>

      <PropertySection title="Appearance">
        <PropertyRow label="Color">
          <ColorProperty textdraws={textdraws} field={COLOR_FIELDS.color} />
        </PropertyRow>

        <SolidNote textdraws={textdraws} />

        <PropertyRow label="Box" ignored={ignored(EProperty.USE_BOX)}>
          <ToggleProperty textdraws={textdraws} field={TOGGLE_FIELDS.useBox} />
        </PropertyRow>

        <PropertyRow label="Box color" ignored={ignored(EProperty.BOX_COLOR)}>
          <ColorProperty textdraws={textdraws} field={COLOR_FIELDS.boxColor} asks={EAsk.BOX_COLOR} />
        </PropertyRow>

        <PropertyRow label="Outline" ignored={ignored(EProperty.OUTLINE)}>
          <NumberProperty textdraws={textdraws} field={NUMBER_FIELDS.outline} />
        </PropertyRow>

        <PropertyRow label="Shadow" ignored={ignored(EProperty.SHADOW)}>
          <NumberProperty textdraws={textdraws} field={NUMBER_FIELDS.shadow} />
        </PropertyRow>

        {hasText && <p data-slot="edge" className="text-[0.6875rem] leading-4 text-muted-foreground">{describeEdge(textdraws.filter(textdraw => isTextFont(textdraw.font)))}</p>}

        <PropertyRow label="Background" ignored={ignored(EProperty.BACKGROUND_COLOR)}>
          <ColorProperty textdraws={textdraws} field={COLOR_FIELDS.backgroundColor} />
        </PropertyRow>

        <PropertyRow label="Proportional" ignored={ignored(EProperty.PROPORTIONAL)}>
          <ToggleProperty textdraws={textdraws} field={TOGGLE_FIELDS.proportional} />
        </PropertyRow>
      </PropertySection>

      {!isPreview && <ModelProperties textdraws={textdraws} />}
    </div>
  );
}

export default SelectionProperties;
