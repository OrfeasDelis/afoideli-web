"use client";
// The selection, kept in view on a phone: below 1024px the summary sits above the steps, so a visitor choosing a finish
// at the bottom of the page sees nothing change. While the steps are on screen and the summary is not, this bar sticks to
// the foot of the window with the photograph, the name and the printed code of the configuration as it stands, and a
// link back up to the summary. It floats, so it carries the overlay shadow; it is hidden from 1024px, where the summary
// is beside the steps, and nothing in it moves. A piece of the site's own (site-selectionbar): the component library
// has no such bar.
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useState, type ReactElement } from "react";
import { Button } from "@/components/ui/Button";
import { SUMMARY_ID, type SummaryView } from "./types";

export interface SelectionBarProps {
  readonly summary: SummaryView;
  /** The element that holds the whole configurator: the bar shows only while some of it is on screen. */
  readonly containerId: string;
}

/** Whether the configurator is on screen and its summary is not: the moment the bar is useful. */
function useBarVisible(containerId: string): boolean {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const container = document.getElementById(containerId);
    const summary = document.getElementById(SUMMARY_ID);
    if (container === null || summary === null) return;
    const on = { container: false, summary: false };
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === container) on.container = entry.isIntersecting;
        if (entry.target === summary) on.summary = entry.isIntersecting;
      }
      setVisible(on.container && !on.summary);
    });
    observer.observe(container);
    observer.observe(summary);
    return () => observer.disconnect();
  }, [containerId]);
  return visible;
}

export function SelectionBar({ summary, containerId }: SelectionBarProps): ReactElement {
  const t = useTranslations("site.configurator");
  const visible = useBarVisible(containerId);
  const { image } = summary;
  return (
    <div className="site-selectionbar" role="region" aria-label={t("yourSelection")} hidden={!visible}>
      <div className="site-selectionbar__thumb">
        {image === null ? null : <Image src={image.src} alt="" width={image.width} height={image.height} />}
      </div>
      <div className="site-selectionbar__text">
        <p className="ad-caption">{summary.title}</p>
        <p className="ad-tech">{summary.code ?? summary.kind}</p>
      </div>
      <Button variant="secondary" href={`#${SUMMARY_ID}`}>
        {t("seeSelection")}
      </Button>
    </div>
  );
}
