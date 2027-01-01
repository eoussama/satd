import type { JSX } from "react";

import type { IOptionMoreProps } from "../../../core/types/props/option-more.props.type.ts";

import { t } from "@satd/language";
import { ChevronRight } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "../../../core/utils/cn.ts";
import { Button } from "../../ui/button.tsx";



/**
 * @description
 * The options that are seldom touched, put away under a button that shows them and hides them again.
 * They are brought into view as they are asked for, since the button is the last thing there is room for in a low window.
 *
 * @param props - The option more props
 * @returns The rendered button, and the options while they show
 */
function OptionMore(props: IOptionMoreProps): JSX.Element {
  const { initially, children } = props;
  const [shown, setShown] = useState(initially);
  const id = useId();
  const optionsRef = useRef<HTMLDivElement>(null);
  const askedRef = useRef(false);

  useLayoutEffect(() => {
    if (shown && askedRef.current) {
      optionsRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [shown]);

  /**
   * @description
   * Show the options, or hide them again
   */
  const onToggle = (): void => {
    askedRef.current = true;
    setShown(!shown);
  };

  return (
    <>
      <Button
        variant="ghost"
        aria-expanded={shown}
        aria-controls={id}
        className="-mx-2 my-1 justify-start gap-1.5 px-2 aria-expanded:bg-transparent aria-expanded:hover:bg-muted"
        onClick={onToggle}
      >
        <ChevronRight className={cn("size-3.5 transition-transform rtl:-scale-x-100", shown && "rotate-90 rtl:-rotate-90")} />
        {t("export.optionMore.more")}
      </Button>

      <div ref={optionsRef} id={id} hidden={!shown}>{shown && children}</div>
    </>
  );
}

export default OptionMore;
