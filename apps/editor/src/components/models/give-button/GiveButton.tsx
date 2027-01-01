import type { JSX } from "react";

import type { IGiveButtonProps } from "../../../core/types/props/give-button.props.type.ts";

import { t } from "@satd/language";
import { FileUp } from "lucide-react";
import { askForCustomFiles } from "../../../core/custom/custom.helper.ts";
import { useCustomStore } from "../../../state/custom.state.ts";
import { Button } from "../../ui/button.tsx";



/**
 * @description
 * The button that asks for the two files of a custom model, wherever something says that this browser does not have them.
 *
 * @param props - The give button props
 * @returns The rendered button, or nothing for a model whose files are here, or that is no custom model of the project
 */
function GiveButton(props: IGiveButtonProps): JSX.Element | null {
  const { model, className } = props;
  const lost = useCustomStore(state => state.statuses.get(model)?.isMissing === true ? state.customs.find(custom => custom.model === model) : undefined);

  if (lost === undefined) {
    return null;
  }

  return (
    <Button variant="outline" size="sm" className={className} onClick={() => void askForCustomFiles(lost)}>
      <FileUp className="size-3.5" />
      {t("models.giveItsFiles")}
    </Button>
  );
}

export default GiveButton;
