// tpl.assist's argument as Assist's props (step 1.7). The template writes its heading and sentence from the system's
// dictionary (assistTitle, assistBody) and the Peristeri showroom's first phone; on the site the heading and sentence
// are content (Site.assist, SITE_PLAN.md 2.6) and the phone comes from a showroom record. For the comparison the props
// carry the system's own text and the demo showroom's phone, with its tel: address written as the system's showroom
// card writes it (phoneLink). Only the visit action's label is the component's own (ds.visit).
import * as z from "zod";
import type { AssistProps } from "@/components/ds/Assist";
import type { LinkView } from "@/components/ds/types";
import { byId, demo, systemWord } from "../component-parity.ts";
import { phoneLink } from "@/components/ds-preview/demo/props/showroom-card";
import { LangOption } from "@/components/ds-preview/demo/schemas";

const AssistArgs = z.tuple([LangOption]);

/** A demo showroom's phone as a link, as the system's templates write it. */
export function demoPhone(showroom: string, index: number): LinkView {
  const phone = byId(demo.showrooms, showroom, "showroom").phones.at(index);
  if (phone === undefined) throw new Error(`The demo showroom ${showroom} has no phone ${index}`);
  return phoneLink(phone);
}

/** Assist's props for one call of tpl.assist({ lang }): the system's text, the visit action to "#", Peristeri's phone. */
export function assistProps(args: readonly unknown[]): AssistProps {
  const [{ lang }] = AssistArgs.parse(args);
  return {
    title: systemWord(lang, "assistTitle"),
    body: systemWord(lang, "assistBody"),
    visitHref: "#",
    phone: demoPhone("peristeri", 0),
  };
}
