import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SpaceView } from "@/components/prototype/SpaceView";
import { SPACE_IDS } from "@/components/prototype/nav";
import { spaceById } from "@/components/prototype/spaces";

export function generateStaticParams() {
  return SPACE_IDS.map((space) => ({ space }));
}

export const dynamicParams = false;

type SpaceProps = { params: Promise<{ locale: string; space: string }> };

export async function generateMetadata({ params }: SpaceProps): Promise<Metadata> {
  const { space } = await params;
  const found = spaceById(space);
  return found === undefined ? {} : { title: found.label };
}

export default async function SpacePage({ params }: SpaceProps) {
  const { locale, space } = await params;
  setRequestLocale(locale);
  const found = spaceById(space);
  if (found === undefined) notFound();
  return <SpaceView space={found} />;
}
