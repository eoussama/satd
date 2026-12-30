import type { JSX } from "react";

import type { IGroupSectionProps } from "../../../core/types/props/group-section.props.type.ts";

import { ECommand } from "../../../core/enums/command.enum.ts";
import CommandTextButton from "../../generic/command-text-button/CommandTextButton.tsx";
import PropertySection from "../property-section/PropertySection.tsx";



/**
 * @description
 * The section of the properties that holds what is selected together: with several things it groups them, and with groups alone it takes them apart.
 * With a group among others it does either. In any case it makes a prefab of it.
 *
 * @param props - The group section props
 * @returns The rendered section
 */
function GroupSection(props: IGroupSectionProps): JSX.Element {
  const { isOne, hasGroup } = props;

  return (
    <PropertySection title={isOne ? "Group" : "Together"}>
      <div className="flex flex-wrap gap-1.5">
        {!isOne && <CommandTextButton command={ECommand.GROUP} hint="Hold them together as one" />}
        {hasGroup && <CommandTextButton command={ECommand.UNGROUP} hint="Take the group apart, and leave what is in it where it is" />}
        <CommandTextButton command={ECommand.MAKE_PREFAB} hint="Save it to be put again and again, on any screen of any project" />
      </div>
    </PropertySection>
  );
}

export default GroupSection;
