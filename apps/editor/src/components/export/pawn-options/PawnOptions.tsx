import type { JSX } from "react";

import type { IPawnSettings } from "../../../core/types/export.type.ts";
import type { IPawnOptionsProps } from "../../../core/types/props/pawn-options.props.type.ts";

import { EFloatStyle, EPawnTarget, EVariableShape, MAX_FIXED_DECIMALS } from "@satd/pawn";
import { useId } from "react";
import { DEFAULT_PAWN_SETTINGS } from "../../../core/consts/export.const.ts";
import {
  ACCENT_CHOICES,
  COLOR_CHOICES,
  FLOAT_CHOICES,
  INDENT_CHOICES,
  LINE_ENDING_CHOICES,
  PALETTE_COLOR_CHOICES,
  SETTER_CHOICES,
} from "../../../core/consts/pawn-options.const.ts";
import { listVariableChoices, toUsedVariables } from "../../../core/export/variables.helper.ts";
import NumberSetting from "../../settings/number-setting/NumberSetting.tsx";
import OptionChoice from "../option-choice/OptionChoice.tsx";
import OptionMore from "../option-more/OptionMore.tsx";
import OptionName from "../option-name/OptionName.tsx";
import OptionRow from "../option-row/OptionRow.tsx";
import OptionSwitch from "../option-switch/OptionSwitch.tsx";



/**
 * @description
 * The options that are put away under More
 */
const RARE: ReadonlyArray<keyof IPawnSettings> = ["declarations", "comments", "accents", "longNames", "unknownDefaults", "indent", "lineEnding", "keepsArguments", "keepsSetters"];

/**
 * @description
 * How a project is written as Pawn code: every option the pawn package has but the server, each with what it does to the code as it is.
 * The server is what is changed most, and stands where whoever shows the options has it at hand.
 *
 * - An option shows only while it does something: how many decimals there are while they are fixed, what the arrays are called
 *   while there are arrays, the names of groups while there are groups, those of colors while a palette is used, and what one server alone has
 *   while the code is for that server.
 * - The ones a scripter seldom touches are under More, which starts open when one of them was changed.
 * - What was read of imported code has two options of its own, while one of the TextDraws was imported, and the names of its script are a choice among the variables.
 *
 * @param props - The pawn options props
 * @returns The rendered options
 */
function PawnOptions(props: IPawnOptionsProps): JSX.Element {
  const { settings, imported, scripted, grouped, painted, onChange } = props;
  const decimalsId = useId();
  const isArray = settings.variables === EVariableShape.ARRAY;
  const isSamp = settings.target === EPawnTarget.SAMP;

  return (
    <>
      <OptionChoice label="Setters" value={settings.setters} choices={SETTER_CHOICES} onChange={setters => onChange({ setters })} />
      <OptionChoice label="Variables" value={toUsedVariables(settings.variables, scripted)} choices={listVariableChoices(scripted)} onChange={variables => onChange({ variables })} />

      {isArray && <OptionName label="Global array" hint="Holds the global TextDraws, by number." value={settings.globalArray} onChange={globalArray => onChange({ globalArray })} />}
      {isArray && <OptionName label="Player array" hint="Holds the per-player ones, by player and by number." value={settings.playerArray} onChange={playerArray => onChange({ playerArray })} />}

      <OptionSwitch
        label="Functions"
        hint="Wraps the code in functions that create, show and hide the TextDraws, three for each scope."
        checked={settings.functions}
        onChange={functions => onChange({ functions })}
      />

      {settings.functions && <OptionName label="Function name" hint="Hud gives CreateGlobalHud, ShowPlayerHud and so on." value={settings.functionName} onChange={functionName => onChange({ functionName })} />}

      <OptionChoice label="Numbers" value={settings.floatStyle} choices={FLOAT_CHOICES} onChange={floatStyle => onChange({ floatStyle })} />

      {settings.floatStyle === EFloatStyle.FIXED && (
        <OptionRow label="Decimals" hint="How many each number has. One that needs more is changed." hintId={decimalsId}>
          <NumberSetting unit="#" title="Decimals" value={settings.decimals} step={1} min={1} max={MAX_FIXED_DECIMALS} integer onChange={decimals => onChange({ decimals })} />
        </OptionRow>
      )}

      <OptionChoice label="Colors" value={settings.colorStyle} choices={COLOR_CHOICES} onChange={colorStyle => onChange({ colorStyle })} />

      {painted && <OptionChoice label="Palette colors" value={settings.paletteColors} choices={PALETTE_COLOR_CHOICES} onChange={paletteColors => onChange({ paletteColors })} />}

      <OptionMore initially={RARE.some(option => settings[option] !== DEFAULT_PAWN_SETTINGS[option])}>
        {imported && (
          <OptionSwitch
            label="Computed values"
            hint="Writes what imported code computed, such as HUD_X + 4.0, back as it was, until you change the value here."
            checked={settings.keepsArguments}
            onChange={keepsArguments => onChange({ keepsArguments })}
          />
        )}

        {imported && (
          <OptionSwitch
            label="Imported setters"
            hint="Writes every setter imported code had, in its order, also those that are not needed."
            checked={settings.keepsSetters}
            onChange={keepsSetters => onChange({ keepsSetters })}
          />
        )}

        <OptionSwitch
          label="Declarations"
          hint="Declares the variables above the code. Turn it off when your script declares them already."
          checked={settings.declarations}
          onChange={declarations => onChange({ declarations })}
        />

        {grouped && (
          <OptionSwitch
            label="Comments"
            hint="Writes the name of each group over what is in it. The code is the same without."
            checked={settings.comments}
            onChange={comments => onChange({ comments })}
          />
        )}

        <OptionChoice label="Accented letters" value={settings.accents} choices={ACCENT_CHOICES} onChange={accents => onChange({ accents })} />

        {isSamp
          ? (
              <OptionSwitch
                label="Unknown defaults"
                hint="Also writes what SA-MP's own defaults are not known for: clicks and model previews."
                checked={settings.unknownDefaults}
                onChange={unknownDefaults => onChange({ unknownDefaults })}
              />
            )
          : (
              <OptionSwitch
                label="Long names"
                hint="Writes SetPreviewVehicleColours, and not the short name that every compiler takes."
                checked={settings.longNames}
                onChange={longNames => onChange({ longNames })}
              />
            )}

        {settings.functions && <OptionChoice label="Indent" value={settings.indent} choices={INDENT_CHOICES} onChange={indent => onChange({ indent })} />}

        <OptionChoice label="Line endings" value={settings.lineEnding} choices={LINE_ENDING_CHOICES} onChange={lineEnding => onChange({ lineEnding })} />
      </OptionMore>
    </>
  );
}

export default PawnOptions;
