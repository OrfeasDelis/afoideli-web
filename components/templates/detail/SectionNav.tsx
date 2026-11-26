"use client";
// The section nav (SectionNav in the original design package, design-system/floor-bath/source/pages/_ds_nav.js): jump
// links under the head, sticky under the header, the section in view marked with aria-current. A link is a plain
// anchor; the sections keep their own scroll margin (the stylesheet).
import { useTranslations } from "next-intl";
import { useEffect, useState, type ReactElement } from "react";

export interface SectionLink {
  readonly id: string;
  readonly label: string;
}

export interface SectionNavProps {
  readonly sections: readonly SectionLink[];
}

export function SectionNav({ sections }: SectionNavProps): ReactElement | null {
  const t = useTranslations("tpl.pageNav");
  const [current, setCurrent] = useState<string | undefined>(sections[0]?.id);
  const key = sections.map((section) => section.id).join();
  useEffect(() => {
    const elements = key.split(",").flatMap((id) => {
      const element = document.getElementById(id);
      return element === null ? [] : [element];
    });
    if (elements.length === 0 || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setCurrent(entry.target.id);
      },
      { rootMargin: "-40% 0px -55% 0px" },
    );
    for (const element of elements) observer.observe(element);
    return () => observer.disconnect();
  }, [key]);
  if (sections.length < 2) return null;
  return (
    <nav className="section-nav" aria-label={t("label")}>
      {sections.map((section) => (
        <a key={section.id} href={`#${section.id}`} aria-current={current === section.id ? "true" : undefined}>
          {section.label}
        </a>
      ))}
    </nav>
  );
}
