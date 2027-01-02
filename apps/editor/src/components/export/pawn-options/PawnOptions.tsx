import type { JSX } from "react";

import type { IPawnSettings } from "../../../core/types/export.type.ts";
import type { IPawnOptionsProps } from "../../../core/types/props/pawn-options.props.type.ts";

import { t } from "@satd/language";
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
      <OptionChoice label={t("common.setters")} value={settings.setters} choices={SETTER_CHOICES} onChange={setters => onChange({ setters })} />
      <OptionChoice label={t("common.variables")} value={toUsedVariables(settings.variables, scripted)} choices={listVariableChoices(scripted)} onChange={variables => onChange({ variables })} />

      {isArray && <OptionName label={t("common.globalArray")} hint={t("export.holdsGlobalTextdrawsByNumber")} value={settings.globalArray} onChange={globalArray => onChange({ globalArray })} />}
      {isArray && <OptionName label={t("common.playerArray")} hint={t("export.holdsPerPlayerOnesByPlayerAnd")} value={settings.playerArray} onChange={playerArray => onChange({ playerArray })} />}

      <OptionSwitch
        label={t("common.functions")}
        hint={t("export.wrapsTheCodeInFunctionsThatCreate")}
        checked={settings.functions}
        onChange={functions => onChange({ functions })}
      />

      {settings.functions && <OptionName label={t("common.functionName")} hint={t("export.hudGivesCreateglobalhudShowplayerhudAndSoOn")} value={settings.functionName} onChange={functionName => onChange({ functionName })} />}

      {settings.functions && (
        <OptionSwitch
          label={t("export.readyForAGamemode")}
          hint={t("export.addsWhatYourScriptCalls")}
          checked={settings.gamemode}
          onChange={gamemode => onChange({ gamemode })}
        />
      )}

      <OptionChoice label={t("common.numbers")} value={settings.floatStyle} choices={FLOAT_CHOICES} onChange={floatStyle => onChange({ floatStyle })} />

      {settings.floatStyle === EFloatStyle.FIXED && (
        <OptionRow label={t("common.decimals")} hint={t("export.howManyEachNumberHasOneThat")} hintId={decimalsId}>
          <NumberSetting unit="#" title={t("common.decimals")} value={settings.decimals} step={1} min={1} max={MAX_FIXED_DECIMALS} integer onChange={decimals => onChange({ decimals })} />
        </OptionRow>
      )}

      <OptionChoice label={t("common.colorsTitle")} value={settings.colorStyle} choices={COLOR_CHOICES} onChange={colorStyle => onChange({ colorStyle })} />

      {painted && <OptionChoice label={t("common.paletteColors")} value={settings.paletteColors} choices={PALETTE_COLOR_CHOICES} onChange={paletteColors => onChange({ paletteColors })} />}

      <OptionMore initially={RARE.some(option => settings[option] !== DEFAULT_PAWN_SETTINGS[option])}>
        {imported && (
          <OptionSwitch
            label={t("common.computedValues")}
            hint={t("export.writesWhatImportedCodeComputedSuchAs")}
            checked={settings.keepsArguments}
            onChange={keepsArguments => onChange({ keepsArguments })}
          />
        )}

        {imported && (
          <OptionSwitch
            label={t("common.importedSetters")}
            hint={t("export.writesEverySetterImportedCodeHadIn")}
            checked={settings.keepsSetters}
            onChange={keepsSetters => onChange({ keepsSetters })}
          />
        )}

        <OptionSwitch
          label={t("common.declarations")}
          hint={t("export.declaresTheVariablesAboveTheCodeTurn")}
          checked={settings.declarations}
          onChange={declarations => onChange({ declarations })}
        />

        {grouped && (
          <OptionSwitch
            label={t("common.comments")}
            hint={t("export.writesTheNameOfEachGroupOver")}
            checked={settings.comments}
            onChange={comments => onChange({ comments })}
          />
        )}

        <OptionChoice label={t("common.accentedLetters")} value={settings.accents} choices={ACCENT_CHOICES} onChange={accents => onChange({ accents })} />

        {isSamp
          ? (
              <OptionSwitch
                label={t("common.unknownDefaults")}
                hint={t("export.alsoWritesWhatSaMpsOwnDefaults")}
                checked={settings.unknownDefaults}
                onChange={unknownDefaults => onChange({ unknownDefaults })}
              />
            )
          : (
              <OptionSwitch
                label={t("common.longNames")}
                hint={t("export.writesSetpreviewvehiclecoloursAndNotTheShortName")}
                checked={settings.longNames}
                onChange={longNames => onChange({ longNames })}
              />
            )}

        {settings.functions && <OptionChoice label={t("common.indent")} value={settings.indent} choices={INDENT_CHOICES} onChange={indent => onChange({ indent })} />}

        <OptionChoice label={t("common.lineEndings")} value={settings.lineEnding} choices={LINE_ENDING_CHOICES} onChange={lineEnding => onChange({ lineEnding })} />
      </OptionMore>
    </>
  );
}

export default PawnOptions;
