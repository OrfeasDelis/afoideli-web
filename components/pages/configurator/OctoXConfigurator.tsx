"use client";
// The Octo X configurator: the steps and the summary, the selection kept in the address (use-query.ts). The address is
// completed to all four choices on the first change, and a stale or invented value in a shared link is replaced by the
// first real option (resolveOcto), so what the summary shows is always one product in the data.
import { useTranslations } from "next-intl";
import { useMemo, type ReactElement } from "react";
import { OCTO_KEYS, chooseOcto, octoSteps, octoSummary, resolveOcto, type OctoData, type OctoKey } from "./octo-x";
import { SelectionBar } from "./SelectionBar";
import { Steps } from "./Steps";
import { Documents, Summary } from "./Summary";
import { CONFIG_ID, type ConfiguratorText } from "./types";
import { useQuery } from "./use-query";

export interface OctoXConfiguratorProps {
  readonly data: OctoData;
  /** The configurator's page in the page's language, which a saved choice leads back to. */
  readonly path: string;
  readonly enquiryHref: string;
}

const keyOf = (stepId: string): OctoKey | undefined => OCTO_KEYS.find((key) => key === stepId);

export function OctoXConfigurator({ data, path, enquiryHref }: OctoXConfiguratorProps): ReactElement {
  const t = useTranslations("site.configurator");
  const ds = useTranslations("ds");
  const text: ConfiguratorText = useMemo(() => ({ t, onRequest: ds("onRequest") }), [t, ds]);
  const [query, update] = useQuery();
  const resolved = useMemo(() => resolveOcto(data, query), [data, query]);
  const steps = useMemo(() => octoSteps(data, resolved, text), [data, resolved, text]);
  const summary = useMemo(() => octoSummary(data, resolved, text, path), [data, resolved, text, path]);
  const choose = (stepId: string, value: string): void => {
    const key = keyOf(stepId);
    if (key !== undefined) update({ ...chooseOcto(data, query, key, value) });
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
