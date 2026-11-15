"use client";
// The Itaca washbasin configurator: the steps and the summary, the selection kept in the address (use-query.ts). The
// address is completed on the first change; a stale or invented value in a shared link is replaced by a default
// (resolveItaca), so what the summary shows is always a product the data lists, in finishes it lists.
import { useMemo, type ReactElement } from "react";
import { ITACA_KEYS, chooseItaca, itacaSteps, itacaSummary, resolveItaca, type ItacaData, type ItacaKey } from "./itaca";
import { SelectionBar } from "./SelectionBar";
import { Steps } from "./Steps";
import { Documents, Summary } from "./Summary";
import { CONFIG_ID } from "./types";
import { useQuery } from "./use-query";

export interface ItacaConfiguratorProps {
  readonly data: ItacaData;
  readonly enquiryHref: string;
}

const keyOf = (stepId: string): ItacaKey | undefined => ITACA_KEYS.find((key) => key === stepId);

export function ItacaConfigurator({ data, enquiryHref }: ItacaConfiguratorProps): ReactElement {
  const [query, update] = useQuery();
  const resolved = useMemo(() => resolveItaca(data, query), [data, query]);
  const steps = useMemo(() => itacaSteps(data, resolved), [data, resolved]);
  const summary = useMemo(() => itacaSummary(data, resolved), [data, resolved]);
  const choose = (stepId: string, value: string): void => {
    const key = keyOf(stepId);
    if (key !== undefined) update({ ...chooseItaca(data, query, key, value) });
  };
  return (
    <div className="lab-config fb-lab-config site-config" id={CONFIG_ID}>
      <Summary summary={summary} />
      <Steps steps={steps} onChoose={choose} />
      <Documents summary={summary} enquiryHref={enquiryHref} />
      <SelectionBar summary={summary} containerId={CONFIG_ID} />
    </div>
  );
}
