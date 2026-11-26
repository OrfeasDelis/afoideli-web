// The source line under a section drawn from a sheet (round 17, wave 5): «Πηγή: …», as the system's technical table
// writes it (tpl.techTable.source), the document as the record names it.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";

export function RecordSource({ source }: { readonly source: string }): ReactElement {
  const t = useTranslations("tpl.techTable");
  return <p className="ad-caption fb-record-source">{t("source", { source })}</p>;
}
