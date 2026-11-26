"use client";
// The Itaca washbasin configurator: the steps and the summary, the selection kept in the address (use-query.ts). The
// address is completed on the first change; a stale or invented value in a shared link is replaced by a default
// (resolveItaca), so what the summary shows is always a product the data lists, in finishes it lists.
import { useTranslations } from "next-intl";
import { useMemo, type ReactElement } from "react";
import { ITACA_KEYS, chooseItaca, itacaSteps, itacaSummary, resolveItaca, type ItacaData, type ItacaKey } from "./itaca";
import { SelectionBar } from "./SelectionBar";
import { Steps } from "./Steps";
import { Documents, Summary } from "./Summary";
import { CONFIG_ID, type ConfiguratorText } from "./types";
import { useQuery } from "./use-query";

export interface ItacaConfiguratorProps {
  readonly data: ItacaData;
  /** The configurator's page in the page's language, which a saved choice leads back to. */
  readonly path: string;
  readonly enquiryHref: string;
}

const keyOf = (stepId: string): ItacaKey | undefined => ITACA_KEYS.find((key) => key === stepId);

export function ItacaConfigurator({ data, path, enquiryHref }: ItacaConfiguratorProps): ReactElement {
  const t = useTranslations("site.configurator");
  const ds = useTranslations("ds");
  const text: ConfiguratorText = useMemo(() => ({ t, onRequest: ds("onRequest") }), [t, ds]);
  const [query, update] = useQuery();
  const resolved = useMemo(() => resolveItaca(data, query), [data, query]);
  const steps = useMemo(() => itacaSteps(data, resolved, text), [data, resolved, text]);
  const summary = useMemo(() => itacaSummary(data, resolved, text, path), [data, resolved, text, path]);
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
